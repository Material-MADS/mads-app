"""What the server writes in its log (CONTRIBUTING.md, "Logging")."""

import ast

from django.test import SimpleTestCase
from django.urls import NoReverseMatch, reverse

from .base import PASSWORD, SmokeTestCase
from .test_appctl import REPO_ROOT
from .test_saved_models import server_output

APPS = ("analysis", "common", "datamanagement", "docs", "madsapp", "more", "prediction", "users")
LEVELS = {"debug", "info", "warning", "error", "exception", "critical"}


class LogMessageTests(SimpleTestCase):
    def test_every_message_is_a_text_in_the_code(self):
        # logger.info(value) says nothing about the value, and may show users' data.
        calls = [
            (f"{path.relative_to(REPO_ROOT)}:{node.lineno}", node)
            for app in APPS
            for path in (REPO_ROOT / app).rglob("*.py")
            for node in ast.walk(ast.parse(path.read_text(encoding="utf-8")))
            if isinstance(node, ast.Call)
            and isinstance(node.func, ast.Attribute)
            and node.func.attr in LEVELS
            and isinstance(node.func.value, ast.Name)
            and node.func.value.id == "logger"
        ]
        self.assertTrue(calls, "no log call was found")
        bad = sorted(
            place
            for place, call in calls
            if not (
                call.args
                and isinstance(call.args[0], ast.Constant)
                and isinstance(call.args[0].value, str)
            )
        )
        self.assertEqual(bad, [])


class UnusedWorkspaceRoutesTests(SimpleTestCase):
    def test_the_test_actions_are_gone(self):
        # They read a session value that nothing wrote, so they always failed.
        for name in ("test-new", "temp-update", "clear", "save"):
            with self.subTest(name=name), self.assertRaises(NoReverseMatch):
                reverse(f"analysis:workspace-api-{name}")
        with self.assertRaises(NoReverseMatch):
            reverse("analysis:workspace-api-test", kwargs={"pk": 1})


class DataSourceLogTests(SmokeTestCase):
    def test_reading_the_data_does_not_log_the_name(self):
        self.client.login(email="owner@example.com", password=PASSWORD)
        url = reverse("datamanagement:datasource_content", kwargs={"id": self.datasource.id})
        with server_output() as output:
            self.assertEqual(self.client.get(url).status_code, 200)
        self.assertNotIn(self.datasource.name, output.getvalue())
