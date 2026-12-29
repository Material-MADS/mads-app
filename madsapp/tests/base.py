"""Shared fixtures for the smoke tests.

The smoke tests pin down the current behaviour of the main pages and APIs so
that dependency upgrades (Python, Django, DRF, ...) can be checked against it.
"""

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from analysis.models import Workspace
from datamanagement.models import DataSource
from prediction.models import PretrainedModel
from users.models import User


PASSWORD = "smoke-test-password"

CSV_CONTENT = b"x,y\n1,2\n2,4\n3,6\n4,8\n"

WORKSPACE_CONTENTS = {
    "components": [{"id": "c1", "type": "histogram", "settings": {"bins": 5}}],
    "dataSource": {"id": None},
}

MODEL_METADATA = {
    "inports": [{"name": "x"}],
    "outports": [{"name": "y"}],
}


class SmokeTestCase(TestCase):
    """Creates an owner, another user, a superuser and one private resource of each kind."""

    def setUp(self):
        self.owner = User.objects.create_user(email="owner@example.com", password=PASSWORD)
        self.other = User.objects.create_user(email="other@example.com", password=PASSWORD)
        self.admin = User.objects.create_superuser(email="admin@example.com", password=PASSWORD)

        self.datasource = DataSource(name="Smoke data", owner=self.owner)
        self.datasource.file = SimpleUploadedFile("smoke.csv", CSV_CONTENT, content_type="text/csv")
        self.datasource.save()

        self.workspace = Workspace.objects.create(
            name="Smoke workspace",
            owner=self.owner,
            contents=WORKSPACE_CONTENTS,
        )

        self.pmodel = PretrainedModel(name="Smoke model", owner=self.owner, metadata=MODEL_METADATA)
        self.pmodel.file = SimpleUploadedFile("smoke.pkl", b"not a real model")
        self.pmodel.save()
