"""One log line for each calculation: what it was, its rows, its time and how it ended."""

import re
from unittest import mock

from django.urls import reverse
from sklearn.linear_model import LinearRegression

from analysis.api.utils import limits, processor

from .base import PASSWORD
from .test_calculation_limits import CalculationTestCase
from .test_prediction import model_file

LOGGER = "analysis.api.utils.timing"
LINE = re.compile(
    r"^(?P<level>\w+):[\w.]+:Calculation (?P<end>done|failed): task=(?P<task>\S+) "
    r"type=(?P<type>\S+) rows=(?P<rows>\d+) seconds=(?P<seconds>\d+\.\d{3})"
    r"(?: error=(?P<error>\w+))?$"
)


class CalculationTimingTests(CalculationTestCase):
    def one_line(self, logs):
        self.assertEqual(len(logs.output), 1, logs.output)
        match = LINE.match(logs.output[0])
        self.assertIsNotNone(match, logs.output[0])
        return match.groupdict()

    def assertLine(self, logs, **expected):
        line = self.one_line(logs)
        self.assertEqual({key: line[key] for key in expected}, expected)

    def test_a_view_that_was_calculated(self):
        with self.assertLogs(LOGGER, "INFO") as logs:
            response = self.post(self.model_view("regression", "Linear", 0))
        self.assertEqual(response.status_code, 200)
        self.assertLine(
            logs, level="INFO", end="done", task="view", type="regression", rows="4", error=None
        )

    def test_the_time_is_that_of_the_calculation(self):
        with mock.patch("analysis.api.utils.timing.perf_counter", side_effect=[10.0, 12.5]):
            with self.assertLogs(LOGGER, "INFO") as logs:
                self.post(self.pie([1, 2, 3], 2))
        self.assertLine(logs, type="pie", rows="3", seconds="2.500")

    def test_a_calculation_that_raises_an_error(self):
        # The text of the error can quote the data; its type cannot.
        failing = mock.Mock(side_effect=ValueError("SecretColumn"))
        with mock.patch.dict(processor.processor_map, {"pie": failing}):
            with self.assertLogs(LOGGER, "INFO") as logs:
                response = self.post(self.pie([1, 2, 3], 2))
        self.assertEqual(response.status_code, 400)
        self.assertLine(logs, level="WARNING", end="failed", type="pie", error="ValueError")

    def test_a_calculation_that_answers_with_an_error(self):
        failing = mock.Mock(return_value={"status": "error", "detail": "SecretColumn"})
        with mock.patch.dict(processor.processor_map, {"pie": failing}):
            with self.assertLogs(LOGGER, "INFO") as logs:
                response = self.post(self.pie([1, 2, 3], 2))
        self.assertEqual(response.status_code, 500)
        self.assertLine(logs, level="WARNING", end="failed", type="pie", error="returned")

    def test_a_request_with_too_many_rows(self):
        with mock.patch.object(limits, "MAX_ROWS", 3):
            with self.assertLogs(LOGGER, "INFO") as logs:
                self.assertRefused(self.post(self.pie([1, 2, 3, 4], 2)), "rows")
        self.assertLine(logs, end="failed", type="pie", rows="4", error="ValueError")

    def save_model(self, view):
        body = {
            "name": "m",
            "overwrite": False,
            "id": None,
            "viewSettings": {
                **view,
                "newValues": {"featureColumns": ["x"], "targetColumn": "y"},
            },
        }
        url = reverse("prediction:models-api-create-with-param")
        return self.api.post(url, body, format="json")

    def test_saving_a_model(self):
        with self.assertLogs(LOGGER, "INFO") as logs:
            response = self.save_model(self.model_view("regression", "Linear", 0))
        self.assertEqual(response.status_code, 200)
        self.assertLine(logs, end="done", task="save-model", type="regression", rows="4")

    def test_an_unknown_type_is_not_written_to_the_log(self):
        # This API passes the type on without a check.
        view = self.model_view("Secret\nColumn", "Linear", 0)
        with self.assertLogs(LOGGER, "INFO") as logs, self.assertRaises(KeyError):
            self.save_model(view)
        self.assertLine(logs, end="failed", task="save-model", type="unknown", error="KeyError")

    def predict(self, values):
        self.client.login(email="owner@example.com", password=PASSWORD)
        url = reverse("prediction:model-detail", kwargs={"id": self.pmodel.id})
        return self.client.post(url, values)

    def test_a_prediction(self):
        self.pmodel.file = model_file(LinearRegression().fit([[1], [2], [3]], [2, 4, 6]))
        self.pmodel.save()
        with self.assertLogs(LOGGER, "INFO") as logs:
            response = self.predict({"x": "4"})
        self.assertAlmostEqual(response.context["outputs"]["value"], 8.0)
        self.assertLine(logs, end="done", task="predict", type="values", rows="1")

    def test_a_prediction_whose_model_cannot_be_loaded(self):
        with self.assertLogs(LOGGER, "INFO") as logs:
            self.assertEqual(self.predict({"x": "4"}).status_code, 200)
        self.assertLine(logs, end="failed", task="predict", error="ModelNotLoadable")

    def test_a_prediction_from_molecules_counts_the_lines(self):
        self.pmodel.metadata = {
            "input_type": "SMILES",
            "outports": [{"name": "y"}],
            "input_spec": ["SMILES"],
        }
        self.pmodel.save()
        with self.assertLogs(LOGGER, "INFO") as logs:
            self.predict({"SMILES": "CCO\nCCC\nCCN"})
        self.assertLine(logs, task="predict", type="molecules", rows="3")
