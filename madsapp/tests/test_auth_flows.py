"""Characterization tests for the account flows and stored JSON.

They pin down behaviour that the Django 3.2 -> 5.2 upgrade can change:
the signup activation token (users/tokens.py), password reset, CSRF checks
behind the HTTPS proxy, logging out by POST, and JSON stored through the
jsonfield package.
"""

import re

from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.test import Client, override_settings
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from analysis.models import Workspace
from prediction.models import PretrainedModel
from users.models import User
from users.tokens import account_activation_token

from .base import PASSWORD, SmokeTestCase

NEW_PASSWORD = "a-new-smoke-test-password-42"


def _path_in(message, url_name):
    """Return the path of the first link to url_name found in an email body."""
    prefix = reverse(url_name, kwargs={"uidb64": "UID", "token": "TOKEN"}).split("UID")[0]
    match = re.search(re.escape(prefix) + r'[^\s"<]+', message.body)
    if match is None:
        raise AssertionError(f"no {url_name} link in the email:\n{message.body}")
    return match.group(0)


class SignupActivationTests(SmokeTestCase):
    def signup(self, email="new@example.com"):
        return self.client.post(
            reverse("signup"),
            {
                "email": email,
                "password1": NEW_PASSWORD,
                "password2": NEW_PASSWORD,
                "agreement": "on",
            },
        )

    def test_signup_creates_an_inactive_user_and_sends_the_activation_link(self):
        response = self.signup()
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Please confirm your email address")
        user = User.objects.get(email="new@example.com")
        self.assertFalse(user.is_active)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["new@example.com"])
        _path_in(mail.outbox[0], "activate")

    def test_activation_link_activates_and_logs_in_the_user(self):
        self.signup()
        path = _path_in(mail.outbox[0], "activate")
        response = self.client.get(path)
        self.assertEqual(response.status_code, 200)
        user = User.objects.get(email="new@example.com")
        self.assertTrue(user.is_active)
        self.assertEqual(int(self.client.session["_auth_user_id"]), user.pk)

    def test_activation_link_works_only_once(self):
        # The token hashes is_active, so it stops matching after activation.
        self.signup()
        path = _path_in(mail.outbox[0], "activate")
        self.client.get(path)
        self.client.logout()
        response = self.client.get(path)
        self.assertNotIn("_auth_user_id", self.client.session)
        # The view answers 200 with a reassuring text even for a bad link.
        self.assertEqual(response.status_code, 200)

    def test_token_hash_value_is_pk_timestamp_and_is_active(self):
        # Tokens already sent by email must stay valid when users/tokens.py
        # stops using six.
        user = User.objects.get(email="owner@example.com")
        self.assertEqual(
            account_activation_token._make_hash_value(user, 1234567),
            f"{user.pk}1234567True",
        )


class PasswordResetTests(SmokeTestCase):
    def test_password_reset_by_email(self):
        response = self.client.post(reverse("password_reset"), {"email": "owner@example.com"})
        self.assertRedirects(
            response, reverse("password_reset_done"), fetch_redirect_response=False
        )
        self.assertEqual(len(mail.outbox), 1)

        path = _path_in(mail.outbox[0], "password_reset_confirm")
        response = self.client.get(path)
        # Django replaces the token in the URL with 'set-password' and redirects.
        self.assertEqual(response.status_code, 302)
        response = self.client.post(
            response.url,
            {
                "new_password1": NEW_PASSWORD,
                "new_password2": NEW_PASSWORD,
            },
        )
        self.assertRedirects(
            response,
            reverse("password_reset_complete"),
            fetch_redirect_response=False,
        )
        self.assertTrue(self.client.login(username="owner@example.com", password=NEW_PASSWORD))

    def test_password_reset_confirm_rejects_a_wrong_token(self):
        uid = urlsafe_base64_encode(force_bytes(self.owner.pk))
        url = reverse("password_reset_confirm", kwargs={"uidb64": uid, "token": "wrong-token"})
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.context["validlink"])
        self.assertTrue(
            default_token_generator.check_token(
                self.owner,
                default_token_generator.make_token(self.owner),
            )
        )


@override_settings(
    ALLOWED_HOSTS=["cads.example.org"],
    SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO", "https"),
)
class CsrfBehindHttpsProxyTests(SmokeTestCase):
    """A browser posting the login form through the HTTPS reverse proxy.

    Django 4.0+ compares the Origin header with the request's scheme and host,
    so the proxy must tell Django that the original request was HTTPS.
    """

    HOST = "cads.example.org"

    def setUp(self):
        super().setUp()
        self.browser = Client(enforce_csrf_checks=True)
        self.headers = {
            "HTTP_HOST": self.HOST,
            "HTTP_X_FORWARDED_PROTO": "https",
            "HTTP_REFERER": f"https://{self.HOST}/accounts/login/",
        }

    def post_login(self, **extra):
        self.browser.get(reverse("login"), **self.headers)
        token = self.browser.cookies["csrftoken"].value
        return self.browser.post(
            reverse("login"),
            {"username": "owner@example.com", "password": PASSWORD, "csrfmiddlewaretoken": token},
            **self.headers,
            **extra,
        )

    def test_login_from_the_same_https_origin_is_accepted(self):
        response = self.post_login(HTTP_ORIGIN=f"https://{self.HOST}")
        self.assertEqual(response.status_code, 302)
        self.assertIn("_auth_user_id", self.browser.session)

    def test_login_without_the_csrf_token_is_refused(self):
        self.browser.get(reverse("login"), **self.headers)
        response = self.browser.post(
            reverse("login"),
            {"username": "owner@example.com", "password": PASSWORD},
            HTTP_ORIGIN=f"https://{self.HOST}",
            **self.headers,
        )
        self.assertEqual(response.status_code, 403)


class LogoutByPostTests(SmokeTestCase):
    def test_logout_by_post(self):
        self.client.force_login(self.owner)
        response = self.client.post(reverse("logout"), {"next": "/analysis/"})
        self.assertRedirects(response, "/analysis/", fetch_redirect_response=False)
        self.assertNotIn("_auth_user_id", self.client.session)


class StoredJsonTests(SmokeTestCase):
    """Workspace.contents and PretrainedModel.metadata use jsonfield.JSONField."""

    CONTENTS = {
        "components": [
            {"id": "c1", "type": "scatter", "settings": {"size": 2.5, "labels": ["α", "温度"]}},
            {
                "id": "c2",
                "type": "table",
                "settings": {"columns": [], "visible": True, "none": None},
            },
        ],
        "dataSource": {"id": None},
        "nested": {"deep": {"list": [1, [2, [3]]]}},
    }

    def test_workspace_contents_round_trip(self):
        ws = Workspace.objects.create(name="JSON", owner=self.owner, contents=self.CONTENTS)
        self.assertEqual(Workspace.objects.get(id=ws.id).contents, self.CONTENTS)

    def test_workspace_contents_can_be_null(self):
        ws = Workspace.objects.create(name="Empty", owner=self.owner, contents=None)
        self.assertIsNone(Workspace.objects.get(id=ws.id).contents)

    def test_pretrained_model_metadata_round_trip(self):
        self.assertEqual(
            PretrainedModel.objects.get(id=self.pmodel.id).metadata,
            {"inports": [{"name": "x"}], "outports": [{"name": "y"}]},
        )

    def test_workspace_contents_through_the_api(self):
        self.client.force_login(self.owner)
        url = reverse("analysis:workspace-api-detail", kwargs={"pk": self.workspace.id})
        response = self.client.patch(
            url, {"contents": self.CONTENTS}, content_type="application/json"
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(Workspace.objects.get(id=self.workspace.id).contents, self.CONTENTS)
