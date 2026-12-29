"""production.py, loaded the way the server loads it.

Django ignores settings it no longer knows without a warning, so these tests
read the effective values in a separate process with the server's variables.
"""

import ast
import json
import os
import subprocess
import sys

from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT

SERVER_ENV = {
    "DJANGO_SETTINGS_MODULE": "madsapp.settings.production",
    "SECRET_KEY": "production-settings-test",
    "ALLOWED_HOSTS": "cads.example.org",
    "DATABASE_URL": "postgres://user:password@db/app_db",
    "REDIS_URL": "redis://redis",
    "EMAIL_HOST": "localhost",
    "EMAIL_HOST_USER": "",
    "EMAIL_HOST_PASSWORD": "",
    "APP_DISABLE_SIGNUP": "False",
    "MAX_FILE_SIZE": "10485760",
}

# Every setting in Django 3.2's global_settings that 5.2 no longer has; Django
# ignores them without a warning.
REMOVED_SETTINGS = {
    "DEFAULT_HASHING_ALGORITHM": "Django 4.0",
    "PASSWORD_RESET_TIMEOUT_DAYS": "Django 4.0 (use PASSWORD_RESET_TIMEOUT)",
    "SECURE_BROWSER_XSS_FILTER": "Django 4.0 (browsers dropped X-XSS-Protection)",
    "USE_L10N": "Django 5.0 (always on)",
    "DEFAULT_FILE_STORAGE": "Django 5.1 (use STORAGES)",
    "STATICFILES_STORAGE": "Django 5.1 (use STORAGES)",
}


def production_settings(**env):
    code = (
        "import json, django; django.setup(); from django.conf import settings; "
        'print(json.dumps({"STORAGES": settings.STORAGES, '
        '"CSRF_TRUSTED_ORIGINS": list(settings.CSRF_TRUSTED_ORIGINS), '
        '"SESSION_COOKIE_SECURE": settings.SESSION_COOKIE_SECURE, '
        '"CSRF_COOKIE_SECURE": settings.CSRF_COOKIE_SECURE}))'
    )
    child_env = {
        key: value
        for key, value in os.environ.items()
        if key not in SERVER_ENV and key != "CSRF_TRUSTED_ORIGINS"
    }
    child_env.update(SERVER_ENV, **env)
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=REPO_ROOT,
        env=child_env,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(result.stdout.strip().splitlines()[-1])


class ProductionSettingsTest(SimpleTestCase):
    def test_static_files_are_compressed_with_hashed_names(self):
        storages = production_settings()["STORAGES"]
        self.assertEqual(
            storages["staticfiles"]["BACKEND"],
            "whitenoise.storage.CompressedManifestStaticFilesStorage",
        )
        self.assertEqual(
            storages["default"]["BACKEND"],
            "django.core.files.storage.FileSystemStorage",
        )

    def test_csrf_trusted_origins_come_from_the_environment(self):
        # Needed when users reach the site under a name or port that differs
        # from the Host header the proxy sends (Django 4.0+ checks Origin).
        self.assertEqual(production_settings()["CSRF_TRUSTED_ORIGINS"], [])
        origins = production_settings(
            CSRF_TRUSTED_ORIGINS="https://cads.example.org,https://cads.example.org:8443",
        )["CSRF_TRUSTED_ORIGINS"]
        self.assertEqual(origins, ["https://cads.example.org", "https://cads.example.org:8443"])

    def test_cookies_are_sent_over_https_only(self):
        settings = production_settings()
        self.assertIs(settings["SESSION_COOKIE_SECURE"], True)
        self.assertIs(settings["CSRF_COOKIE_SECURE"], True)


class RemovedSettingsTest(SimpleTestCase):
    def test_settings_modules_do_not_set_removed_settings(self):
        found = []
        for path in sorted((REPO_ROOT / "madsapp" / "settings").glob("*.py*")):
            if path.suffix not in (".py", ".example"):
                continue
            for node in ast.walk(ast.parse(path.read_text())):
                if (
                    isinstance(node, ast.Name)
                    and isinstance(node.ctx, ast.Store)
                    and node.id in REMOVED_SETTINGS
                ):
                    found.append(f"{path.name}: {node.id} (removed in {REMOVED_SETTINGS[node.id]})")
        self.assertEqual(found, [])
