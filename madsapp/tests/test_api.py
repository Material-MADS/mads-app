"""Smoke tests: the REST APIs the frontend calls (assets/js/app/mads-cmv/api/)."""

import re

from django.urls import reverse

from rest_framework.test import APIClient

from analysis.models import Workspace

from .base import WORKSPACE_CONTENTS, SmokeTestCase


# URL names the frontend resolves with django-js-reverse (Urls['...']).
FRONTEND_URL_NAMES = [
    "analysis:analysis-view-update",
    "analysis:cuser",
    "analysis:workspace-api-detail",
    "analysis:workspace-api-list",
    "analysis:workspace-api-owned",
    "analysis:workspace-detail",
    "analysis:workspace-update",
    "datamanagement:datasource_content",
    "datamanagement:datasource_rest_api",
    "prediction:models-api-create-with-param",
    "prediction:models-api-owned",
    "prediction:models-api-update-with-param",
]


class ReadApiSmokeTests(SmokeTestCase):
    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    def test_get_endpoints(self):
        endpoints = [
            reverse("datamanagement:datasource_rest_api"),
            reverse("datamanagement:datasource_rest_api", kwargs={"id": self.datasource.id}),
            reverse("analysis:workspace-api-list"),
            reverse("analysis:workspace-api-detail", kwargs={"pk": self.workspace.id}),
            reverse("analysis:workspace-api-owned"),
            reverse("analysis:cuser"),
            reverse("prediction:models-api-list"),
            reverse("prediction:models-api-detail", kwargs={"pk": self.pmodel.id}),
            reverse("prediction:models-api-owned"),
        ]
        for url in endpoints:
            with self.subTest(url=url):
                self.assertEqual(self.api.get(url).status_code, 200)

    def test_rest_auth_endpoints_are_gone(self):
        # django-rest-auth does not work on Django 4+. No code in this repository
        # calls it: the frontend reads the current user from analysis:cuser and
        # logs in with the session. Tokens made in the admin still work.
        for path in ("/rest-auth/user/", "/rest-auth/login/"):
            with self.subTest(path=path):
                self.assertEqual(self.api.get(path).status_code, 404)

    def test_answers_json_to_a_browser_too(self):
        # Not the browsable API of REST framework, a page for developers.
        response = self.api.get(
            reverse("analysis:workspace-api-owned"), HTTP_ACCEPT="text/html,*/*;q=0.8"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/json")

    def test_owned_lists_contain_only_own_resources(self):
        workspaces = self.api.get(reverse("analysis:workspace-api-owned")).json()
        self.assertEqual([w["id"] for w in workspaces], [str(self.workspace.id)])
        models = self.api.get(reverse("prediction:models-api-owned")).json()
        self.assertEqual([m["id"] for m in models], [str(self.pmodel.id)])

    def test_current_user(self):
        data = self.api.get(reverse("analysis:cuser")).json()
        self.assertEqual(data["email"], "owner@example.com")

    def test_other_user_does_not_see_private_workspace(self):
        api = APIClient()
        api.force_authenticate(self.other)
        url = reverse("analysis:workspace-api-detail", kwargs={"pk": self.workspace.id})
        self.assertEqual(api.get(url).status_code, 404)


class WorkspaceWriteApiSmokeTests(SmokeTestCase):
    """Workspace contents is a JSONField; it must round-trip as a dict."""

    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    def test_create_workspace(self):
        response = self.api.post(
            reverse("analysis:workspace-api-list"),
            {"name": "Created", "contents": WORKSPACE_CONTENTS},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.content)
        created = Workspace.objects.get(id=response.json()["id"])
        self.assertEqual(created.owner, self.owner)
        self.assertEqual(created.contents, WORKSPACE_CONTENTS)

    def test_update_workspace_contents(self):
        url = reverse("analysis:workspace-api-detail", kwargs={"pk": self.workspace.id})
        new_contents = {"components": [], "dataSource": {"id": str(self.datasource.id)}}
        response = self.api.patch(url, {"contents": new_contents}, format="json")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(self.api.get(url).json()["contents"], new_contents)
        self.workspace.refresh_from_db()
        self.assertIsInstance(self.workspace.contents, dict)
        self.assertEqual(self.workspace.contents, new_contents)

    def test_other_user_cannot_update_workspace(self):
        api = APIClient()
        api.force_authenticate(self.other)
        url = reverse("analysis:workspace-api-detail", kwargs={"pk": self.workspace.id})
        response = api.patch(url, {"name": "hijacked"}, format="json")
        # A private workspace of someone else is filtered out of the queryset.
        self.assertEqual(response.status_code, 404)
        self.workspace.refresh_from_db()
        self.assertEqual(self.workspace.name, "Smoke workspace")


class AnonymousApiTests(SmokeTestCase):
    """Visitors who are not logged in (design/access-control.md)."""

    def setUp(self):
        super().setUp()
        self.api = APIClient()

    def test_owned_lists_need_a_login(self):
        for name in ("analysis:workspace-api-owned", "prediction:models-api-owned"):
            with self.subTest(name=name):
                self.assertEqual(self.api.get(reverse(name)).status_code, 403)

    def test_creating_needs_a_login(self):
        requests = [
            ("analysis:workspace-api-list", {"name": "Anonymous", "contents": WORKSPACE_CONTENTS}),
            ("prediction:models-api-list", {"name": "Anonymous"}),
        ]
        for name, data in requests:
            with self.subTest(name=name):
                response = self.api.post(reverse(name), data, format="json")
                self.assertEqual(response.status_code, 403, response.content)

    def test_public_workspace_is_still_readable(self):
        self.workspace.accessibility = Workspace.ACCESSIBILITY_PUBLIC
        self.workspace.save()
        url = reverse("analysis:workspace-api-detail", kwargs={"pk": self.workspace.id})
        self.assertEqual(self.api.get(url).status_code, 200)


class ViewUpdateApiSmokeTests(SmokeTestCase):
    """analysis-view-update runs the analysis components (numpy, pandas, scikit-learn)."""

    def test_anonymous_request_is_refused(self):
        # Calculations use the server's CPU and memory, so they need a login.
        # Saved views keep their results, so public workspaces still show
        # without this API (design/access-control.md).
        response = APIClient().post(
            reverse("analysis:analysis-view-update"), self.regression_payload(), format="json"
        )
        self.assertIn(response.status_code, (401, 403), response.content)

    def test_linear_regression(self):
        payload = self.regression_payload()
        api = APIClient()
        api.force_authenticate(self.owner)
        response = api.post(reverse("analysis:analysis-view-update"), payload, format="json")
        self.assertEqual(response.status_code, 200, response.content)
        result = response.json()
        self.assertEqual(set(result), {"scores", "d1", "d2"})
        for predicted, expected in zip(result["d1"]["y--Predicted"], [2, 4, 6, 8]):
            self.assertAlmostEqual(predicted, expected)

    def test_unknown_requests_are_refused_with_a_reason(self):
        api = APIClient()
        api.force_authenticate(self.owner)
        view = self.regression_payload()["view"]
        for name, payload in {
            "unknown type": {"view": {**view, "type": "no-such-view"}, "data": {}},
            # Only the prediction API builds models.
            "internal type": {"view": {**view, "type": "optimizer_model"}, "data": {}},
            "type is not text": {"view": {**view, "type": ["regression"]}, "data": {}},
            "no type": {"view": {}, "data": {}},
            "no view": {"data": {}},
            "view is not an object": {"view": "regression"},
            "not an object": ["regression"],
        }.items():
            with self.subTest(name):
                response = api.post(
                    reverse("analysis:analysis-view-update"), payload, format="json"
                )
                self.assertEqual(response.status_code, 400, response.content[:300])
                self.assertIn("view type", response.json()["detail"])

    @staticmethod
    def regression_payload():
        return {
            "view": {
                "type": "regression",
                "settings": {
                    "featureColumns": ["x"],
                    "targetColumn": "y",
                    "method": "Linear",
                    "methodArguments": {},
                    "cvmethod": "KFold",
                    "cvmethodArg": 2,
                },
            },
            "data": {"x": [1, 2, 3, 4], "y": [2, 4, 6, 8]},
        }


class RequestBodySizeTests(SmokeTestCase):
    """The browser sends the data with each calculation (design/calculations.md).

    DRF 3.17.2+ applies DATA_UPLOAD_MAX_MEMORY_SIZE to JSON bodies, and
    Django's default for it is only 2.5 MB.
    """

    def post_with_body_of(self, megabytes):
        payload = ViewUpdateApiSmokeTests.regression_payload()
        payload["padding"] = "x" * (megabytes * 1024 * 1024)
        self.client.force_login(self.owner)
        return self.client.post(
            reverse("analysis:analysis-view-update"), payload, content_type="application/json"
        )

    def test_a_large_data_source_is_accepted(self):
        response = self.post_with_body_of(3)
        self.assertEqual(response.status_code, 200, response.content[:200])

    def test_a_body_over_the_limit_is_refused(self):
        self.assertEqual(self.post_with_body_of(11).status_code, 400)


class JsReverseSmokeTests(SmokeTestCase):
    def test_frontend_url_names_are_exported(self):
        script = self.client.get(reverse("js_reverse")).content.decode()
        exported = set(re.findall(r'"([\w-]+:[\w-]+)"', script))
        missing = [name for name in FRONTEND_URL_NAMES if name not in exported]
        self.assertEqual(missing, [])
