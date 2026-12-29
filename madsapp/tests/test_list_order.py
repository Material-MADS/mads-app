"""The lists show the resource that was changed last first.

The ids are random (UUIDs), so ordering by them shuffles the lists.
"""

from datetime import datetime, timedelta, timezone

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from analysis.models import Workspace
from datamanagement.models import DataSource
from prediction.models import PretrainedModel

LISTS = {
    "datamanagement:index": DataSource,
    "analysis:index": Workspace,
    "prediction:index": PretrainedModel,
}


class ListOrderTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create(email="owner@example.com", is_active=True)
        start = datetime(2026, 1, 1, tzinfo=timezone.utc)
        for model in LISTS.values():
            for i in range(12):
                resource = model.objects.create(name=f"{i:02}", owner=cls.user, accessibility="pub")
                # update() because save() sets the time itself.
                model.objects.filter(pk=resource.pk).update(modified=start + timedelta(days=i))

    def shown(self, url_name, page):
        response = self.client.get(reverse(url_name), {"page": page})
        return [row.record.name for row in response.context["table"].page]

    def test_last_changed_comes_first(self):
        newest_first = [f"{i:02}" for i in reversed(range(12))]
        for visitor in ("anonymous", "owner"):
            if visitor == "owner":
                self.client.force_login(self.user)
            for url_name in LISTS:
                with self.subTest(visitor=visitor, list=url_name):
                    names = self.shown(url_name, 1) + self.shown(url_name, 2)
                    self.assertEqual(names, newest_first)
