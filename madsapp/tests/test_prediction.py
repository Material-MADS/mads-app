"""Predicting with a saved model, including models this server cannot load.

Models are saved with pickle. A model saved with an older scikit-learn may
refer to modules that no longer exist (sklearn.ensemble.forest) or store its
trees in another layout; loading it raised, and the page answered 500.
"""

import io
from unittest import mock

import joblib
from chython import smiles
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from doptools.chem.chem_features import ChythonCircus
from doptools.chem.coloratom import ColorAtom
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR

from .base import PASSWORD, SmokeTestCase

# A pickle of a class from a module that scikit-learn 0.24 renamed.
REMOVED_MODULE = b"csklearn.ensemble.forest\nRandomForestRegressor\n)\x81."


class AnyMolecule:
    """Stands for a model of the optimizer."""

    def predict(self, molecules):
        return [7] * len(molecules)


def model_file(model):
    buffer = io.BytesIO()
    joblib.dump(model, buffer)
    return SimpleUploadedFile("model.pkl", buffer.getvalue())


class PredictionTests(SmokeTestCase):
    def setUp(self):
        super().setUp()
        self.client.login(email="owner@example.com", password=PASSWORD)
        self.url = reverse("prediction:model-detail", kwargs={"id": self.pmodel.id})

    def use_file(self, upload):
        self.pmodel.file = upload
        self.pmodel.save()

    def test_a_current_model_predicts(self):
        self.use_file(model_file(LinearRegression().fit([[1], [2], [3]], [2, 4, 6])))

        response = self.client.post(self.url, {"x": "4"})

        self.assertEqual(response.status_code, 200)
        self.assertAlmostEqual(response.context["outputs"]["value"], 8.0)

    def test_a_model_from_an_older_scikit_learn_is_explained(self):
        self.use_file(SimpleUploadedFile("old.pkl", REMOVED_MODULE))

        response = self.client.post(self.url, {"x": "4"})

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "could not be loaded")
        self.assertContains(response, "Train and save the model again")

    def test_a_file_that_is_not_a_model_is_explained(self):
        # setUp saves 'not a real model' as the file.
        response = self.client.post(self.url, {"x": "4"})

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "could not be loaded")

    def test_a_value_that_is_not_a_number_is_explained(self):
        self.use_file(model_file(LinearRegression().fit([[1], [2], [3]], [2, 4, 6])))
        for value in ("SecretSample", "1,5", "nan", ""):
            with self.subTest(value):
                response = self.client.post(self.url, {"x": value})
                self.assertEqual(response.status_code, 200)
                self.assertTrue(response.context["form"].errors["x"])

    def test_text_after_a_molecule_is_explained(self):
        self.pmodel.metadata = {
            **self.pmodel.metadata,
            "input_type": "SMILES",
            "input_spec": ["SMILES"],
        }
        self.use_file(model_file(AnyMolecule()))

        response = self.client.post(self.url, {"SMILES": "CCO 1.5\nCCC SecretSample"})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Line 2: the experimental value is not a number.")

        response = self.client.post(self.url, {"SMILES": "CCO 1.5\nCCC"})
        self.assertEqual(list(response.context["outputs"]["value"]["Predicted"]), [7, 7])

    def use_molecules(self):
        self.pmodel.metadata = {
            **self.pmodel.metadata,
            "input_type": "SMILES",
            "input_spec": ["SMILES"],
        }
        self.use_file(model_file(AnyMolecule()))

    def test_no_readable_molecule_is_an_error(self):
        self.use_molecules()
        for button in ("predict", "predict_save", "predict_coloratom"):
            with self.subTest(button):
                with self.assertLogs("analysis.api.utils.timing", "WARNING") as logs:
                    response = self.client.post(
                        self.url, {"SMILES": "SecretSample\n???", button: "x"}
                    )
                self.assertContains(response, "None of the lines could be read")
                self.assertNotContains(response, "Prediction result")
                self.assertIn("Calculation failed: task=predict", logs.output[0])
                self.assertNotIn("SecretSample", logs.output[0])

    def test_lines_that_could_not_be_read_are_named(self):
        self.use_molecules()

        # An empty line is no molecule, and does not need a warning.
        text = "CCO\nSecretSample\n\nCCC\n???"
        response = self.client.post(self.url, {"SMILES": text})
        self.assertEqual(list(response.context["outputs"]["value"]["Predicted"]), [7, 7])
        self.assertContains(response, "These lines could not be read and have no prediction: 2, 5.")

        response = self.client.post(self.url, {"SMILES": "CCO\n\nCCC\n"})
        self.assertNotContains(response, "could not be read")

    def test_only_the_first_unread_lines_are_named(self):
        self.use_molecules()
        response = self.client.post(self.url, {"SMILES": "CCO\n" + "???\n" * 25})
        self.assertContains(response, "20, 21 and 5 more.")

    def test_each_line_is_read_on_its_own(self):
        self.use_molecules()
        for text, predicted, unread in (
            ("\nCCO\n???", 1, "3."),
            # A quote that is not closed ends with its line.
            ('CCO\n"???\nCCC', 2, "2."),
            ('CCO\n""\nCCC', 2, "2."),
        ):
            with self.subTest(text):
                response = self.client.post(self.url, {"SMILES": text})
                self.assertEqual(len(response.context["outputs"]["value"]), predicted)
                self.assertContains(response, f"have no prediction: {unread}")

    def test_spaces_around_a_line_do_not_matter(self):
        self.use_molecules()
        response = self.client.post(self.url, {"SMILES": "  CCO 1.5 \n CCC  2 \n  "})
        result = response.context["outputs"]["value"]
        self.assertEqual(list(result["Real"]), [1.5, 2])
        self.assertNotContains(response, "could not be read")

    def test_a_number_or_solvent_is_no_molecule(self):
        self.use_molecules()
        response = self.client.post(self.url, {"SMILES": "CCO\n123\nwater"})
        self.assertContains(response, "have no prediction: 2, 3.")

        # Models with more columns use them.
        self.pmodel.metadata["input_spec"] = ["SMILES", "temperature", "solvent"]
        self.pmodel.save()
        response = self.client.post(self.url, {"SMILES": "CCO 123 water"})
        self.assertEqual(len(response.context["outputs"]["value"]), 1)
        self.assertNotContains(response, "could not be read")

    def test_text_that_is_almost_a_molecule_is_named(self):
        self.use_molecules()
        # An arrow without an end, an unknown isotope and a reaction.
        for text in ("C>", "[999C]", "CCO>>CC=O"):
            with self.subTest(text):
                response = self.client.post(self.url, {"SMILES": f"CCO\n{text}"})
                self.assertContains(response, "have no prediction: 2.")

    # chython writes some molecules in another way, but not these.
    def csv_lines(self, text):
        response = self.client.post(self.url, {"SMILES": text, "predict_save": "x"})
        self.assertEqual(response["Content-Type"], "text/csv")
        return response.content.decode().splitlines()

    def test_the_csv_file_has_a_row_for_each_line(self):
        self.use_molecules()
        for text, rows in (
            ("CC\nCCC", ["0,CC,7", "1,CCC,7"]),
            ("CC\nSecretSample\nCCC", ["0,CC,7", "1,,", "2,CCC,7"]),
            # Unread lines at the start and at the end.
            ("???\nCC\n???", ["0,,", "1,CC,7", "2,,"]),
            # Empty lines keep their place, but those at the end are no lines.
            ("\nCC\n\nCCC\n \n\n", ["0,,", "1,CC,7", "2,,", "3,CCC,7"]),
        ):
            with self.subTest(text):
                self.assertEqual(self.csv_lines(text), [",SMILES,Predicted", *rows])

    def test_the_csv_file_keeps_the_experimental_values_in_their_rows(self):
        self.use_molecules()
        self.assertEqual(
            self.csv_lines("CC 1.5\n??? 2.5\nCCC"),
            [",SMILES,Real,Predicted", "0,CC,1.5,7", "1,,,", "2,CCC,,7"],
        )

    def test_the_page_shows_only_the_lines_with_a_prediction(self):
        self.use_molecules()
        response = self.client.post(self.url, {"SMILES": "CC\n???\nCCC"})
        self.assertEqual(list(response.context["outputs"]["value"]["SMILES"]), ["CC", "CCC"])

    def test_molecules_after_an_unread_line_are_colored(self):
        self.use_molecules()
        molecules = [smiles(text) for text in ("CC", "CCC", "CCCC", "CCN")]
        model = Pipeline(
            [
                ("fragments", ChythonCircus(0, 1)),
                ("scaler", StandardScaler()),
                ("svr", SVR()),
            ]
        )
        self.use_file(model_file(model.fit(molecules, [1, 2, 3, 4])))

        # The drawing is left out: what counts is which molecule gets which colors.
        def colored(text):
            with mock.patch.object(
                ColorAtom,
                "output_html",
                lambda _, molecule, contributions, **options: str(
                    [dict(atoms) for atoms in contributions.values()]
                ),
            ):
                response = self.client.post(self.url, {"SMILES": text, "predict_coloratom": "x"})
            return response.context["outputs"]["value"]

        with_gap, without = colored("CC\n???\nCCN"), colored("CC\nCCN")
        self.assertEqual(len(with_gap), 3)  # the last row is the color scale
        for column in ("SMILES", "Predicted", "ColorAtom"):
            self.assertEqual(list(with_gap[column])[:2], list(without[column])[:2])
        self.assertNotEqual(*list(with_gap["ColorAtom"])[:2])
