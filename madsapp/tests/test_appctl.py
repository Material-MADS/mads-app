"""Tests for bin/appctl, run against stub docker and git commands.

The stubs record every call in a log file, so the tests check which
docker compose commands the script runs, without touching Docker.
"""

import shutil
import stat
import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT = REPO_ROOT / "bin" / "appctl"

DOCKER_STUB = r"""#!/bin/bash
echo "docker $*" >> "$STUB_LOG"
case "$*" in
  "compose version")
    [ -n "$STUB_NO_COMPOSE" ] && exit 1
    echo "Docker Compose version v2.0.0" ;;
  "compose ps")
    echo "cwd $PWD" >> "$STUB_LOG" ;;
  "compose config --images"*)
    # Like the real one: prints the images of dependencies too
    printf 'postgres:18\n%s\n' "${STUB_IMAGE_NAME:-cads-app}" ;;
  "compose ps -a -q app")
    [ -n "$STUB_NO_CONTAINER" ] || echo cid1 ;;
  "inspect --format {{.Image}} {{.Config.Image}} cid1")
    echo "sha256:111 ${STUB_IMAGE_NAME:-cads-app}" ;;
  "image inspect "*":rollback")
    [ -n "$STUB_HAS_ROLLBACK" ] || exit 1 ;;
  "compose exec -T db "*)
    [ -n "$STUB_DB_DOWN" ] && exit 1
    printf 'PGDMP-dump' ;;
esac
exit 0
"""

TAR_STUB = r"""#!/bin/bash
[ -n "$STUB_TAR_FAIL" ] && exit 2
exec /bin/tar "$@"
"""

GIT_STUB = r"""#!/bin/bash
echo "git $*" >> "$STUB_LOG"
exit 0
"""


def write_executable(path, text):
    path.write_text(text)
    path.chmod(path.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)


class AppctlTestCase(SimpleTestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="appctl-test-"))
        self.addCleanup(shutil.rmtree, self.tmp)
        # A copy of the repository layout: the script works from its own root
        self.root = self.tmp / "app"
        (self.root / "bin").mkdir(parents=True)
        shutil.copy2(SCRIPT, self.root / "bin" / "appctl")
        (self.root / "private_media").mkdir()
        (self.root / "private_media" / "a.csv").write_text("x\n1\n")
        stubs = self.tmp / "stubs"
        stubs.mkdir()
        write_executable(stubs / "docker", DOCKER_STUB)
        write_executable(stubs / "git", GIT_STUB)
        write_executable(stubs / "tar", TAR_STUB)
        self.log = self.tmp / "calls.log"
        self.log.touch()
        self.env = {
            "PATH": f"{stubs}:/usr/bin:/bin",
            "HOME": str(self.tmp),
            "STUB_LOG": str(self.log),
        }

    def run_appctl(self, *args, cwd=None, **stub_env):
        env = dict(self.env, **stub_env)
        command = [str(self.root / "bin" / "appctl"), *args]
        if "STUB_UMASK" in stub_env:
            command = ["/bin/bash", "-c", 'umask "$STUB_UMASK"; exec "$@"', "appctl", *command]
        return subprocess.run(
            command,
            cwd=cwd or self.tmp,
            env=env,
            capture_output=True,
            text=True,
            timeout=60,
        )

    def calls(self):
        return self.log.read_text().splitlines()

    def compose_calls(self):
        return [
            c
            for c in self.calls()
            if c.startswith("docker compose ") and c != "docker compose version"
        ]

    def backups(self):
        return sorted((self.root / "backups").glob("*"))


class AppctlBasicTest(AppctlTestCase):
    def test_script_is_executable_in_git(self):
        mode = subprocess.run(
            ["git", "ls-files", "-s", "bin/appctl"],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
        ).stdout.split(" ")[0]
        self.assertEqual(mode, "100755")

    def test_start_stop_restart_status_logs(self):
        cases = {
            ("start",): ["docker compose up -d"],
            ("stop",): ["docker compose down"],
            ("restart",): ["docker compose down", "docker compose up -d"],
            ("status",): ["docker compose ps"],
            ("logs",): ["docker compose logs -f --tail 200 app"],
            ("logs", "nginx"): ["docker compose logs -f --tail 200 nginx"],
        }
        for args, expected in cases.items():
            with self.subTest(args=args):
                self.log.write_text("")
                result = self.run_appctl(*args)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(self.compose_calls(), expected)

    def test_runs_compose_in_the_repository_root(self):
        result = self.run_appctl("status", cwd="/")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(f"cwd {self.root}", self.calls())

    def test_unknown_or_missing_command_prints_usage(self):
        for args in [(), ("frobnicate",)]:
            with self.subTest(args=args):
                result = self.run_appctl(*args)
                self.assertEqual(result.returncode, 2)
                self.assertIn("Usage", result.stderr)
                self.assertEqual(self.compose_calls(), [])

    def test_help(self):
        result = self.run_appctl("help")
        self.assertEqual(result.returncode, 0)
        self.assertIn("Usage", result.stdout)

    def test_fails_without_compose_v2(self):
        result = self.run_appctl("start", STUB_NO_COMPOSE="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Compose v2", result.stderr)
        self.assertEqual(self.compose_calls(), [])

    def test_never_removes_volumes_or_images(self):
        commands = [
            ("start",),
            ("stop",),
            ("restart",),
            ("status",),
            ("logs",),
            ("backup",),
            ("update",),
            ("rollback",),
        ]
        for args in commands:
            self.run_appctl(*args, STUB_HAS_ROLLBACK="1")
        for call in self.calls():
            with self.subTest(call=call):
                words = call.split()
                self.assertNotIn("-v", words)
                self.assertNotIn("--volumes", words)
                self.assertNotIn("--rmi", words)
                self.assertNotIn("rmi", words)
                self.assertNotIn("prune", words)


class AppctlBackupTest(AppctlTestCase):
    def test_backup_dumps_db_and_private_media(self):
        result = self.run_appctl("backup")
        self.assertEqual(result.returncode, 0, result.stderr)
        [backup] = self.backups()
        self.assertEqual((backup / "db.pg_dump").read_text(), "PGDMP-dump")
        listing = subprocess.run(
            ["tar", "-tzf", str(backup / "private_media.tar.gz")],
            capture_output=True,
            text=True,
        ).stdout
        self.assertIn("private_media/a.csv", listing)
        [dump_call] = [c for c in self.calls() if "exec -T db" in c]
        # Credentials come from the db container, not from .env on the host
        self.assertIn("$POSTGRES_USER", dump_call)
        self.assertIn("$POSTGRES_DB", dump_call)

    def test_backup_dir_can_be_changed(self):
        target = self.tmp / "elsewhere"
        result = self.run_appctl("backup", BACKUP_DIR=str(target))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(list(target.glob("*/db.pg_dump"))), 1)

    def test_backups_in_the_same_second_do_not_overwrite(self):
        for _ in range(3):
            result = self.run_appctl("backup")
            self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(self.backups()), 3)

    def test_backup_is_not_readable_by_others(self):
        # The server shares the folder with umask 002
        result = self.run_appctl("backup", cwd=self.tmp, STUB_UMASK="002")
        self.assertEqual(result.returncode, 0, result.stderr)
        [backup] = self.backups()
        for path in [backup, *backup.iterdir()]:
            with self.subTest(path=path.name):
                self.assertEqual(path.stat().st_mode & 0o007, 0)

    def test_backup_fails_when_the_archive_fails(self):
        result = self.run_appctl("backup", STUB_TAR_FAIL="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.backups(), [])

    def test_backup_fails_when_db_is_not_running(self):
        result = self.run_appctl("backup", STUB_DB_DOWN="1")
        self.assertNotEqual(result.returncode, 0)
        # A failed backup must not leave an empty dump that looks like one
        self.assertEqual(self.backups(), [])


class AppctlUpdateRollbackTest(AppctlTestCase):
    def test_update_backs_up_tags_pulls_builds_then_starts(self):
        result = self.run_appctl("update")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(self.backups()), 1)
        calls = self.calls()
        order = [
            calls.index("docker tag sha256:111 cads-app:rollback"),
            calls.index("git pull --ff-only"),
            calls.index("docker compose build app"),
            calls.index("docker compose up -d"),
        ]
        self.assertEqual(order, sorted(order))
        # No downtime while building
        self.assertNotIn("docker compose down", calls)

    def test_update_without_pull(self):
        result = self.run_appctl("update", "--no-pull")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("git pull --ff-only", self.calls())
        self.assertIn("docker compose build app", self.calls())

    def test_update_stops_when_backup_fails(self):
        result = self.run_appctl("update", STUB_DB_DOWN="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("docker compose build app", self.calls())

    def test_update_without_an_app_container_skips_the_tag(self):
        result = self.run_appctl("update", STUB_NO_CONTAINER="1")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(any(c.startswith("docker tag") for c in self.calls()))

    def test_update_keeps_an_explicit_image_tag(self):
        result = self.run_appctl("update", STUB_IMAGE_NAME="cads_app:latest")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("docker tag sha256:111 cads_app:rollback", self.calls())

    def test_rollback_restores_the_tagged_image(self):
        result = self.run_appctl("rollback", STUB_HAS_ROLLBACK="1")
        self.assertEqual(result.returncode, 0, result.stderr)
        calls = self.calls()
        self.assertIn("docker tag cads-app:rollback cads-app", calls)
        self.assertEqual(calls[-1], "docker compose up -d --no-build")
        self.assertIn("migration", result.stderr.lower())

    def test_rollback_without_an_app_container_fails(self):
        result = self.run_appctl("rollback", STUB_HAS_ROLLBACK="1", STUB_NO_CONTAINER="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("docker compose up -d --no-build", self.calls())

    def test_rollback_without_a_tagged_image_fails(self):
        result = self.run_appctl("rollback")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.compose_calls(), ["docker compose ps -a -q app"])
