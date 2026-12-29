"""Tests for bin/start-app.sh, run against stub python and gunicorn commands.

The image collects the static files when it is built, so starting it only
copies them. Started anywhere else, the script still collects them itself.
"""

import shutil
import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT, write_executable

SCRIPT = REPO_ROOT / "bin" / "start-app.sh"

COMMAND_STUB = r"""#!/bin/bash
echo "$(basename "$0") $*" >> "$STUB_LOG"
"""


class StartAppTest(SimpleTestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="start-app-test-"))
        self.addCleanup(shutil.rmtree, self.tmp)
        self.root = self.tmp / "app"
        (self.root / "bin").mkdir(parents=True)
        shutil.copy2(SCRIPT, self.root / "bin" / "start-app.sh")
        stubs = self.tmp / "stubs"
        stubs.mkdir()
        write_executable(stubs / "python", COMMAND_STUB)
        write_executable(stubs / "gunicorn", COMMAND_STUB)
        self.log = self.tmp / "calls.log"
        self.log.touch()
        self.env = {
            "PATH": f"{stubs}:/usr/bin:/bin",
            "HOME": str(self.tmp),
            "STUB_LOG": str(self.log),
        }

    def start(self, **env):
        return subprocess.run(
            ["sh", "./bin/start-app.sh"],
            cwd=self.root,
            env=dict(self.env, **env),
            capture_output=True,
            text=True,
            timeout=60,
        )

    def calls(self):
        return self.log.read_text().splitlines()

    def make_build_dir(self):
        build = self.root / "staticfiles-build"
        (build / "bundles").mkdir(parents=True)
        (build / "bundles" / "main.js").write_text("built")
        (build / "staticfiles.json").write_text('{"paths": {}}')
        return build

    def test_collects_static_files_without_a_build_dir(self):
        result = self.start()

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(
            self.calls()[:2],
            [
                "python manage.py migrate",
                "python manage.py collectstatic --noinput",
            ],
        )
        self.assertTrue(self.calls()[2].startswith("gunicorn madsapp.wsgi"))

    def test_copies_the_files_collected_at_build_time(self):
        build = self.make_build_dir()

        result = self.start(STATIC_BUILD_DIR=str(build))

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("python manage.py collectstatic --noinput", self.calls())
        self.assertEqual(self.calls()[0], "python manage.py migrate")
        self.assertTrue(self.calls()[1].startswith("gunicorn madsapp.wsgi"))
        static = self.root / "staticfiles"
        self.assertEqual((static / "bundles" / "main.js").read_text(), "built")
        self.assertEqual((static / "staticfiles.json").read_text(), '{"paths": {}}')

    def test_copy_replaces_old_files_and_keeps_others(self):
        # On the server, staticfiles is a host directory shared with nginx:
        # the manifest must be replaced, and files of older versions stay.
        build = self.make_build_dir()
        static = self.root / "staticfiles"
        static.mkdir()
        (static / "staticfiles.json").write_text("old")
        (static / "old.js").write_text("old")

        result = self.start(STATIC_BUILD_DIR=str(build))

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual((static / "staticfiles.json").read_text(), '{"paths": {}}')
        self.assertEqual((static / "old.js").read_text(), "old")

    def test_collects_when_the_build_dir_is_missing(self):
        result = self.start(STATIC_BUILD_DIR=str(self.root / "missing"))

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("python manage.py collectstatic --noinput", self.calls())
