"""The browser must not run what another user put in a data source."""

import json

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse

from datamanagement.models import DataSource

MARKUP = "<img src=a onerror=run()>"


class SharedContentTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        owner = get_user_model().objects.create(email="owner@example.com", is_active=True)

        def source(filename):
            return DataSource.objects.create(
                name=MARKUP,
                owner=owner,
                accessibility=DataSource.ACCESSIBILITY_PUBLIC,
                file=SimpleUploadedFile(filename, f"{MARKUP},b\n{MARKUP},1\n".encode()),
            )

        cls.csv = source("data.csv")
        cls.html = source("data.html")

    def test_contents_are_not_a_web_page(self):
        response = self.client.get(reverse("datamanagement:datasource_content", args=[self.csv.id]))
        self.assertEqual(response["Content-Type"], "application/json")
        self.assertEqual(response.json()["data"][0][MARKUP], MARKUP)

    def test_uploaded_file_is_downloaded_and_not_opened(self):
        for source in (self.csv, self.html):
            with self.subTest(file=source.file.name):
                response = self.client.get(source.file.url)
                self.assertEqual(response.status_code, 200)
                self.assertTrue(response["Content-Disposition"].startswith("attachment;"))

    def test_detail_page_has_no_markup_from_the_data(self):
        response = self.client.get(reverse("datamanagement:datasource-detail", args=[self.csv.id]))
        self.assertEqual(response.status_code, 200)
        self.assertNotContains(response, "<img src=a")
        text = response.content.decode()
        element = text.split('<script id="contents" type="application/json">')[1]
        contents = json.loads(json.loads(element.split("</script>")[0]))
        self.assertEqual(contents["data"][0][MARKUP], MARKUP)
