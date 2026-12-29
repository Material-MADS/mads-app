"""The Python tests run on sqlite by default, and on PostgreSQL in CI.

Set TEST_DATABASE_URL (for example postgres://user:password@localhost/app_db)
to run them on PostgreSQL. Django creates and removes a test_ database there.
"""

import os
import unittest

from django.db import connection
from django.test import TestCase


@unittest.skipUnless(os.environ.get("TEST_DATABASE_URL"), "TEST_DATABASE_URL is not set")
class TestDatabaseUrlTest(TestCase):
    def test_runs_on_the_database_given_by_test_database_url(self):
        self.assertEqual(connection.vendor, "postgresql")

    def test_runs_on_postgresql_14_or_later(self):
        # Django 5.2 needs PostgreSQL 14 or later.
        self.assertGreaterEqual(connection.pg_version, 140000)

    def test_requests_are_atomic_as_in_production(self):
        self.assertTrue(connection.settings_dict["ATOMIC_REQUESTS"])
