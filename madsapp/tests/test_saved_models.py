"""Saving a model, and keeping the users' data out of the server's log.

A saved model only loads for sure with the scikit-learn that saved it, so the
version is kept with the model. The log is read by the people who run the
server, so it must not hold the data that users send or get.
"""

import contextlib
import io
import logging

import sklearn
from django.urls import reverse
from rest_framework.test import APIClient
from sklearn.linear_model import LinearRegression
from sklearn.neural_network import MLPRegressor

from prediction.models import PretrainedModel

from .base import PASSWORD, SmokeTestCase
from .test_prediction import model_file

SECRET = "SecretColumn"


@contextlib.contextmanager
def server_output():
    """Collect what is printed or logged at the level of the servers (INFO)."""
    output = io.StringIO()
    handler = logging.StreamHandler(output)
    root = logging.getLogger()
    level = root.level
    root.addHandler(handler)
    root.setLevel(logging.INFO)
    try:
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            yield output
    finally:
        root.removeHandler(handler)
        root.setLevel(level)


class SavedModelTestCase(SmokeTestCase):
    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    @staticmethod
    def linear():
        settings = {
            "featureColumns": ["x"],
            "targetColumn": "y",
            "method": "Linear",
            "methodArguments": {},
            "cvmethod": "KFold",
            "cvmethodArg": 2,
        }
        return {
            "view": {"type": "regression", "settings": settings},
            "data": {"x": [1, 2, 3, 4, 5, 6], "y": [2, 4, 6, 8, 10, 12]},
            "newValues": settings,
        }

    @staticmethod
    def optimized():
        settings = {
            "featureColumns": ["smiles"],
            "targetColumn": "y",
            "method": "Morgan_fingerprints",
            "methodArguments": {"arg1": 1024, "arg2": 2, "arg3": "no"},
            "numericalFeatureColumns": [],
            "solventColumn": "",
        }
        return {
            "view": {
                "type": "optimizer",
                "settings": settings,
                "params": {"method": "RFR", "scaling": "not_scaled", "n_estimators": 5},
            },
            "data": {
                "smiles": ["CCO", "CCC", "CCN", "CCCl"],
                "y": [1, 2, 3, 4],
                SECRET: ["a", "b", "c", "d"],
            },
            "newValues": settings,
        }

    def save(self, view, model=None):
        if model:
            url = reverse("prediction:models-api-update-with-param", kwargs={"pk": model.pk})
        else:
            url = reverse("prediction:models-api-create-with-param")
        response = self.api.post(url, {"name": "Saved", "viewSettings": view}, format="json")
        self.assertEqual(response.status_code, 200, response.content)
        return PretrainedModel.objects.get(name="Saved")


class ModelVersionTests(SavedModelTestCase):
    def test_a_new_model_keeps_the_scikit_learn_version(self):
        for name, view in (("linear", self.linear()), ("optimized", self.optimized())):
            with self.subTest(name):
                model = self.save(view)
                self.assertEqual(model.metadata["versions"], {"scikit-learn": sklearn.__version__})
                model.delete()

    def test_saving_over_a_model_updates_the_version(self):
        self.pmodel.metadata = {**self.pmodel.metadata, "versions": {"scikit-learn": "0.22"}}
        self.pmodel.save()

        model = self.save(self.linear(), self.pmodel)

        self.assertEqual(model.pk, self.pmodel.pk)
        self.assertEqual(model.metadata["versions"], {"scikit-learn": sklearn.__version__})
        self.assertEqual(model.metadata["inports"], [{"name": "x"}])


class LogTests(SavedModelTestCase):
    def test_saving_a_model_does_not_log_the_data(self):
        with server_output() as output:
            model = self.save(self.optimized())
            self.save(self.optimized(), model)
        self.assertIn(f"Created prediction model {model.id}", output.getvalue())
        self.assertIn(f"Updated prediction model {model.id}", output.getvalue())
        self.assertNotIn(SECRET, output.getvalue())

    def test_predicting_does_not_log_the_values(self):
        self.pmodel.file = model_file(LinearRegression().fit([[1], [2], [3]], [2, 4, 6]))
        self.pmodel.save()
        self.client.login(email="owner@example.com", password=PASSWORD)
        url = reverse("prediction:model-detail", kwargs={"id": self.pmodel.id})

        with server_output() as output:
            response = self.client.post(url, {"x": "1234.5"})

        self.assertAlmostEqual(response.context["outputs"]["value"], 2469.0)
        self.assertNotIn("1234.5", output.getvalue())
        self.assertNotIn(str(response.context["outputs"]["value"]), output.getvalue())

    def test_network_analysis_does_not_log_the_data(self):
        data = {
            "linkList": [{"sn": SECRET, "tn": "b", "lw": 1}, {"sn": "b", "tn": "c", "lw": 1}],
            "clusteringMethod": "Greedy",
            "centralityType": "Degree",
        }
        with server_output() as output:
            response = self.api.post(
                reverse("analysis:analysis-view-update"),
                {"view": {"type": "networkAnalysis", "settings": {}}, "data": data},
                format="json",
            )
        self.assertEqual(response.status_code, 200, response.content)
        self.assertIn(SECRET, response.json()["clusters"])
        self.assertNotIn(SECRET, output.getvalue())


class MLPModelTests(SavedModelTestCase):
    """The MLP view can scale its inputs; the saved model has to do the same."""

    @staticmethod
    def mlp(**settings):
        x = [1000 + 5 * i for i in range(200)]
        settings = {
            "featureColumns": ["x"],
            "targetColumn": "y",
            "metric": "True vs Predict",
            "n_layers": 1,
            "layer_1": 20,
            "max_iter": 200,
            "learning_rate_init": 0.01,
            **settings,
        }
        return {
            "view": {"type": "mlp", "settings": settings},
            "data": {"x": x, "y": [(value - 1500) / 100 for value in x]},
            "newValues": settings,
        }

    def predict(self, model, value):
        self.client.login(email="owner@example.com", password=PASSWORD)
        return self.client.post(
            reverse("prediction:model-detail", kwargs={"id": model.id}), {"x": value}
        )

    def test_a_model_with_preprocessing_predicts_from_the_original_values(self):
        for settings in (
            {},
            {"metric": "R2", "early_stopping": True},
            {"metric": "Loss", "splitMode": "Train-Val-Test Split"},
        ):
            with self.subTest(**settings):
                model = self.save(self.mlp(preprocessing=True, **settings))
                self.assertEqual(model.metadata["input_type"], "descriptors_values")
                self.assertNotIn("input_spec", model.metadata)
                for value, expected in ((1100, -4), (1500, 0), (1900, 4)):
                    response = self.predict(model, value)
                    self.assertAlmostEqual(
                        response.context["outputs"]["value"], expected, delta=0.7
                    )
                    self.assertNotContains(response, "MLP view")
                model.delete()

    def test_a_model_without_preprocessing_is_saved_as_it_is(self):
        model = self.save(self.mlp(preprocessing=False))
        self.assertIsInstance(model.load(), MLPRegressor)
        self.assertNotContains(self.predict(model, 1500), "MLP view")

    def test_an_mlp_model_from_before_the_fix_comes_with_a_warning(self):
        # Models without a version are from before the scaler was saved.
        self.pmodel.file = model_file(MLPRegressor(max_iter=5).fit([[1], [2], [3]], [2, 4, 6]))
        self.pmodel.save()
        response = self.predict(self.pmodel, 2)
        self.assertContains(response, "MLP view")
        self.assertContains(response, "save it again")

    def test_other_models_from_before_the_fix_come_without_the_warning(self):
        self.pmodel.file = model_file(LinearRegression().fit([[1], [2], [3]], [2, 4, 6]))
        self.pmodel.save()
        self.assertNotContains(self.predict(self.pmodel, 2), "MLP view")
