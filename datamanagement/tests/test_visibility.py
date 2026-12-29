"""Which data sources each user sees in the lists, and access to the contents.

Every list shows the same data sources: the user's own, the public ones and
the internal ones shared with the user. Administrators get no exception in
the lists; they manage other users' data in the Django admin site.
"""

import uuid

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse

from datamanagement.models import DataSource

User = get_user_model()


class DataSourceVisibilityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create(email="owner@example.com", is_active=True)
        cls.other = User.objects.create(email="other@example.com", is_active=True)
        cls.shared = User.objects.create(email="shared@example.com", is_active=True)
        cls.staff = User.objects.create(email="staff@example.com", is_active=True, is_staff=True)
        cls.admin = User.objects.create(
            email="admin@example.com", is_active=True, is_staff=True, is_superuser=True
        )

        def source(name, accessibility):
            return DataSource.objects.create(
                name=name,
                owner=cls.owner,
                accessibility=accessibility,
                file=SimpleUploadedFile(f"{name}.csv", b"x,y\n1,2\n"),
            )

        cls.private = source("private", DataSource.ACCESSIBILITY_PRIVATE)
        cls.internal_shared = source("internal-shared", DataSource.ACCESSIBILITY_INTERNAL)
        cls.internal_shared.shared_users.add(cls.shared)
        cls.internal = source("internal", DataSource.ACCESSIBILITY_INTERNAL)
        cls.public = source("public", DataSource.ACCESSIBILITY_PUBLIC)

    def expected(self, user):
        if user == self.owner:
            return {"private", "internal-shared", "internal", "public"}
        if user == self.shared:
            return {"internal-shared", "public"}
        return {"public"}

    def list_page(self, user):
        self.client.force_login(user)
        response = self.client.get(reverse("datamanagement:index"))
        self.assertEqual(response.status_code, 200)
        return {row.record.name for row in response.context["table"].page.object_list}

    def list_api(self, user):
        self.client.force_login(user)
        response = self.client.get(reverse("datamanagement:datasource_rest_api"))
        self.assertEqual(response.status_code, 200)
        return {item["name"] for item in response.json()}

    def users(self):
        return [self.owner, self.other, self.shared, self.staff, self.admin]

    def test_list_page(self):
        for user in self.users():
            with self.subTest(user=user.email):
                self.assertEqual(self.list_page(user), self.expected(user))

    def test_list_api(self):
        for user in self.users():
            with self.subTest(user=user.email):
                self.assertEqual(self.list_api(user), self.expected(user))

    def test_contents_of_own_data(self):
        self.client.force_login(self.owner)
        response = self.client.get(
            reverse("datamanagement:datasource_content", args=[self.private.id])
        )
        self.assertEqual(response.status_code, 200)

    def test_contents_of_others_private_data_are_forbidden(self):
        self.client.force_login(self.other)
        response = self.client.get(
            reverse("datamanagement:datasource_content", args=[self.private.id])
        )
        self.assertEqual(response.status_code, 403)

    def test_contents_of_unknown_data_are_not_found(self):
        self.client.force_login(self.owner)
        response = self.client.get(
            reverse("datamanagement:datasource_content", args=[uuid.uuid4()])
        )
        self.assertEqual(response.status_code, 404)
