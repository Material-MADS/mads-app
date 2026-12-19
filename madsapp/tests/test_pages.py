"""Smoke tests: the main HTML pages render for each kind of visitor.

Expected status codes record the current behaviour (Django 3.2). If an upgrade
changes one of them, decide whether the change is intended before editing it.
"""
import json

from django.conf import settings
from django.urls import reverse

from .base import PASSWORD, SmokeTestCase


OWNER, OTHER, ANONYMOUS = 'owner', 'other', 'anonymous'


class PageSmokeTests(SmokeTestCase):

    def page_urls(self):
        """(label, url, {visitor: expected status}) for every main page."""
        ds = {'id': self.datasource.id}
        ws = {'id': self.workspace.id}
        pm = {'id': self.pmodel.id}
        ok_for_all = {OWNER: 200, OTHER: 200, ANONYMOUS: 200}
        # Private resources: the owner sees them, another user gets 403 and an
        # anonymous visitor is sent to the login page (django-rules).
        private = {OWNER: 200, OTHER: 403, ANONYMOUS: 302}
        return [
            ('home', reverse('home'), ok_for_all),
            ('terms', reverse('terms'), ok_for_all),
            ('login', reverse('login'), ok_for_all),
            ('docs-static', reverse('docs:index'), ok_for_all),
            ('more', reverse('more:index'), ok_for_all),
            ('jsreverse', reverse('js_reverse'), ok_for_all),
            # datamanagement
            ('datasource list', reverse('datamanagement:index'), ok_for_all),
            ('datasource list (alias)', reverse('datamanagement:test'), ok_for_all),
            ('datasource add', reverse('datamanagement:datasource-add'),
             {OWNER: 200, OTHER: 200, ANONYMOUS: 302}),
            ('datasource detail', reverse('datamanagement:datasource-detail', kwargs=ds), private),
            ('datasource edit', reverse('datamanagement:datasource-update', kwargs=ds), private),
            ('datasource delete', reverse('datamanagement:datasource-delete', kwargs=ds), private),
            ('datasource content', reverse('datamanagement:datasource_content', kwargs=ds),
             {OWNER: 200, OTHER: 403, ANONYMOUS: 403}),
            # analysis
            ('workspace list', reverse('analysis:index'), ok_for_all),
            # Calculations need a login, so a new analysis does too.
            ('workspace new', reverse('analysis:workspace-new'),
             {OWNER: 200, OTHER: 200, ANONYMOUS: 302}),
            ('workspace detail', reverse('analysis:workspace-detail', kwargs=ws), private),
            ('workspace edit', reverse('analysis:workspace-update', kwargs=ws), private),
            ('workspace delete', reverse('analysis:workspace-delete', kwargs=ws), private),
            # prediction
            ('model list', reverse('prediction:index'), ok_for_all),
            ('model detail', reverse('prediction:model-detail', kwargs=pm), private),
            ('model edit', reverse('prediction:model-update', kwargs=pm), private),
            ('model delete', reverse('prediction:model-delete', kwargs=pm), private),
        ]

    def login_as(self, visitor):
        self.client.logout()
        if visitor == OWNER:
            self.client.force_login(self.owner)
        elif visitor == OTHER:
            self.client.force_login(self.other)

    def test_pages_answer_with_the_expected_status(self):
        for label, url, expected in self.page_urls():
            for visitor, status in expected.items():
                with self.subTest(page=label, visitor=visitor):
                    self.login_as(visitor)
                    response = self.client.get(url)
                    self.assertEqual(response.status_code, status)

    def test_anonymous_visitor_is_redirected_to_login(self):
        url = reverse('datamanagement:datasource-detail', kwargs={'id': self.datasource.id})
        response = self.client.get(url)
        self.assertRedirects(
            response, f"{reverse('login')}?next={url}", fetch_redirect_response=False,
        )

    def test_datasource_content_returns_the_rows_as_json(self):
        # The CSV is parsed with pandas and returned in its "table" JSON format.
        self.client.force_login(self.owner)
        url = reverse('datamanagement:datasource_content', kwargs={'id': self.datasource.id})
        rows = json.loads(self.client.get(url).content)['data']
        self.assertEqual(
            [(r['x'], r['y']) for r in rows], [(1, 2), (2, 4), (3, 6), (4, 8)],
        )

    def test_superuser_sees_private_resources_and_admin(self):
        self.client.force_login(self.admin)
        for url in [
            reverse('admin:index'),
            reverse('datamanagement:datasource-detail', kwargs={'id': self.datasource.id}),
            reverse('analysis:workspace-detail', kwargs={'id': self.workspace.id}),
            reverse('prediction:model-detail', kwargs={'id': self.pmodel.id}),
        ]:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_api_docs_page(self):
        # DRF's coreapi docs (/docs/) are deprecated upstream. This test may be
        # removed together with the page when DRF is upgraded.
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get('/docs/').status_code, 200)

    def test_signup_page(self):
        # Signup is only routed when APP_DISABLE_SIGNUP is not "True".
        self.assertFalse(settings.DISABLE_SIGNUP)
        self.assertEqual(self.client.get(reverse('signup')).status_code, 200)


class AuthSmokeTests(SmokeTestCase):

    def test_login_with_password(self):
        response = self.client.post(
            reverse('login'), {'username': 'owner@example.com', 'password': PASSWORD},
        )
        self.assertRedirects(response, settings.LOGIN_REDIRECT_URL, fetch_redirect_response=False)
        self.assertEqual(int(self.client.session['_auth_user_id']), self.owner.pk)

    def test_logout_by_get_link(self):
        # The templates log out with a GET link (templates/base.html). Django 5
        # accepts only POST on LogoutView, so this test will fail after the
        # upgrade until the links become forms.
        self.client.force_login(self.owner)
        response = self.client.get(f"{reverse('logout')}?next=/analysis/")
        self.assertRedirects(response, '/analysis/', fetch_redirect_response=False)
        self.assertNotIn('_auth_user_id', self.client.session)
