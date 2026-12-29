"""nginx/nginx.conf.example must tell Django that a request came over HTTPS.

production.py trusts the header named in SECURE_PROXY_SSL_HEADER. If nginx
does not send it, request.is_secure() is False behind the TLS proxy, and
Django 4.0+ refuses every POST whose Origin is https://<host> (CSRF).
"""

import ast
import re

from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT


def production_setting(name):
    """The literal value of a setting in production.py, read without importing it
    (importing it needs the server's environment variables)."""
    tree = ast.parse((REPO_ROOT / "madsapp" / "settings" / "production.py").read_text())
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(
            isinstance(target, ast.Name) and target.id == name for target in node.targets
        ):
            return ast.literal_eval(node.value)
    raise AssertionError(f"{name} is not set in production.py")


class NginxExampleTest(SimpleTestCase):
    def test_sends_the_header_that_django_trusts_for_https(self):
        meta_name, https_value = production_setting("SECURE_PROXY_SSL_HEADER")
        self.assertTrue(meta_name.startswith("HTTP_"))
        header = meta_name[len("HTTP_") :].replace("_", "-").lower()

        conf = (REPO_ROOT / "nginx" / "nginx.conf.example").read_text()
        sent = {
            name.lower(): value
            for name, value in re.findall(r"^\s*proxy_set_header\s+(\S+)\s+(\S+);", conf, re.M)
        }
        self.assertEqual(sent.get(header), "$scheme", f"nginx does not send {header}")
        # nginx's $scheme is "https" on the TLS server, which is what Django expects.
        self.assertEqual(https_value, "https")
