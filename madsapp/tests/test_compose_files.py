"""The Docker Compose files must run a PostgreSQL that Django 5.2 supports.

docker-compose.yml.example is what servers copy; e2e/docker-compose.yml is
what the browser smoke tests run.
"""

import re

from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT

COMPOSE_FILES = ["docker-compose.yml.example", "e2e/docker-compose.yml"]

# Django 5.2 supports PostgreSQL 14 and later.
OLDEST_POSTGRES = 14


class ComposeFilesTest(SimpleTestCase):
    def postgres_major(self, text):
        versions = re.findall(r"^\s*image:\s*postgres:(\d+)", text, re.M)
        self.assertEqual(len(versions), 1, "one postgres service with a major version tag")
        return int(versions[0])

    def test_postgres_is_new_enough_for_django(self):
        for name in COMPOSE_FILES:
            with self.subTest(file=name):
                text = (REPO_ROOT / name).read_text()
                self.assertGreaterEqual(self.postgres_major(text), OLDEST_POSTGRES)

    def test_the_data_volume_is_mounted_where_the_image_keeps_its_data(self):
        # From 18 the official image keeps its data in /var/lib/postgresql/<major>/docker
        # and declares the volume at /var/lib/postgresql. A volume mounted at the
        # old /var/lib/postgresql/data would not hold the data.
        for name in COMPOSE_FILES:
            with self.subTest(file=name):
                text = (REPO_ROOT / name).read_text()
                mounts = re.findall(r"^\s*-\s*\S+:(/var/lib/postgresql\S*)", text, re.M)
                expected = (
                    "/var/lib/postgresql"
                    if self.postgres_major(text) >= 18
                    else "/var/lib/postgresql/data"
                )
                for mount in mounts:
                    self.assertEqual(mount, expected)
