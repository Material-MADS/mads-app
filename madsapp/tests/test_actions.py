"""Smoke tests: state-changing pages and private file access."""

from django.contrib.messages import get_messages
from django.urls import reverse

from analysis.models import Workspace
from datamanagement.models import DataSource
from prediction.models import PretrainedModel

from .base import CSV_CONTENT, SmokeTestCase


class DeleteViewSmokeTests(SmokeTestCase):
    """The delete views override DeleteView.delete() to add a message.

    Django 4.0 routes POST through form_valid() instead of delete(), so these
    messages silently disappear after the upgrade unless the views are changed.
    """

    def assert_deleted(self, url_name, obj, model, success_url, message):
        self.client.force_login(self.owner)
        response = self.client.post(reverse(url_name, kwargs={"id": obj.id}))
        self.assertRedirects(response, success_url, fetch_redirect_response=False)
        self.assertFalse(model.objects.filter(id=obj.id).exists())
        messages = [str(m) for m in get_messages(response.wsgi_request)]
        self.assertIn(message, messages)

    def test_delete_datasource(self):
        self.assert_deleted(
            "datamanagement:datasource-delete",
            self.datasource,
            DataSource,
            reverse("datamanagement:index"),
            "The data source is deleted.",
        )

    def test_delete_workspace(self):
        self.assert_deleted(
            "analysis:workspace-delete",
            self.workspace,
            Workspace,
            reverse("analysis:index"),
            "The workspace is deleted.",
        )

    def test_delete_pretrained_model(self):
        self.assert_deleted(
            "prediction:model-delete",
            self.pmodel,
            PretrainedModel,
            reverse("prediction:index"),
            "The pretrained model is deleted.",
        )

    def test_other_user_cannot_delete(self):
        self.client.force_login(self.other)
        url = reverse("datamanagement:datasource-delete", kwargs={"id": self.datasource.id})
        response = self.client.post(url)
        self.assertEqual(response.status_code, 403)
        self.assertTrue(DataSource.objects.filter(id=self.datasource.id).exists())


class PrivateMediaSmokeTests(SmokeTestCase):
    """Uploaded files are served through django-private-storage with allow_custom_users."""

    def file_url(self):
        return reverse("serve_private_file", kwargs={"path": self.datasource.file.name})

    def test_owner_can_download_the_file(self):
        self.client.force_login(self.owner)
        response = self.client.get(self.file_url())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b"".join(response.streaming_content), CSV_CONTENT)

    def test_other_user_cannot_download_the_file(self):
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.file_url()).status_code, 403)

    def test_anonymous_visitor_cannot_download_the_file(self):
        self.assertEqual(self.client.get(self.file_url()).status_code, 403)
