"""The Docker image is built on the server, in the folder that also holds the
secrets and the users' files. .dockerignore must keep them out of the image.
"""

from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT

# Paths on the server that must not reach the build context.
SERVER_ONLY = [
    ".env",
    "docker-compose.yml",
    "nginx",
    "private_media",
    "mediafiles",
    "staticfiles",
    "docs-static",
    "backups",
    "logs",
    "db.sqlite3",
]


class DockerignoreTest(SimpleTestCase):
    def test_server_files_are_ignored(self):
        lines = (REPO_ROOT / ".dockerignore").read_text().splitlines()
        patterns = {line.strip().strip("/") for line in lines}
        missing = [path for path in SERVER_ONLY if path not in patterns]
        self.assertEqual(missing, [])
