"""The models and the migrations must stay in sync."""
from io import StringIO

from django.core.management import call_command
from django.test import TestCase


class MigrationSmokeTests(TestCase):

    def test_no_missing_migrations(self):
        out = StringIO()
        try:
            call_command('makemigrations', '--check', '--dry-run', stdout=out, stderr=out)
        except SystemExit:
            self.fail(f'Models have changes without migrations:\n{out.getvalue()}')
