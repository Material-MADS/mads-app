"""Limits on what one calculation request may ask of the server.

Calculations run in the web workers, and anyone can sign up, so sizes that
come from the request are bounded (design/calculations.md).
"""

import base64
import os
import tempfile
from io import BytesIO
from unittest import mock

from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from analysis.api.utils import limits
from prediction.forms import PredictionForm
from prediction.models import PretrainedModel

from .test_api import SmokeTestCase

URL = "analysis:analysis-view-update"

CIF = """data_NaCl
_cell_length_a 5.64
_cell_length_b 5.64
_cell_length_c 5.64
_cell_angle_alpha 90
_cell_angle_beta 90
_cell_angle_gamma 90
_symmetry_space_group_name_H-M 'P 1'
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
Na1 Na 0.0 0.0 0.0
Cl1 Cl 0.5 0.5 0.5
"""


class CalculationTestCase(SmokeTestCase):
    """Helpers: requests for each kind of calculation."""

    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    def post(self, view):
        return self.api.post(reverse(URL), view, format="json")

    def assertRefused(self, response, name):
        self.assertEqual(response.status_code, 400, response.content)
        self.assertIn(name, str(response.json()["detail"]))

    @staticmethod
    def model_view(view_type, method, arg2):
        return {
            "view": {
                "type": view_type,
                "settings": {
                    "featureColumns": ["x"],
                    "targetColumn": "y",
                    "method": method,
                    "methodArguments": {"arg1": 0, "arg2": arg2},
                    "cvmethod": "KFold",
                    "cvmethodArg": 2,
                },
            },
            "data": {"x": [1, 2, 3, 4], "y": [0, 1, 0, 1]},
        }

    @staticmethod
    def pie(values, bins):
        return {"view": {"type": "pie", "settings": {"bins": bins}}, "data": values}

    @staticmethod
    def gaussian_process(rows, number=100, **settings):
        columns = ["x"] if "route" in settings else [{"column": "x", "min": 0, "max": 3}]
        return {
            "view": {
                "type": "gaussianProcess",
                "settings": {
                    "featureColumns": columns,
                    "targetColumn": "y",
                    "kernel": "ConstantKernel() * RBF() + WhiteKernel()",
                    "targetEI": "Maximization",
                    "numberOfElements": number,
                    **settings,
                },
            },
            "data": {"x": list(range(rows)), "y": [i % 2 for i in range(rows)]},
        }

    @staticmethod
    def monte_cat(model, iterations):
        return {
            "view": {
                "type": "monteCat",
                "settings": {
                    "temperature": 100,
                    "iterations": iterations,
                    "randomSeed": True,
                    "targetColumn": "y",
                    "selectedDataSource": "Data Management",
                    "machineLearningModel": model,
                    "baseDescriptors": ["a", "b"],
                },
            },
            "data": {
                "a": list(range(20)),
                "b": [i % 3 for i in range(20)],
                "y": [2 * i for i in range(20)],
            },
        }

    @staticmethod
    def molecules(view_type, method, arg1, arg2):
        return {
            "view": {
                "type": view_type,
                "settings": {
                    "featureColumns": ["smiles"],
                    "targetColumn": "y",
                    "method": method,
                    "methodArguments": {"arg1": arg1, "arg2": arg2, "arg3": "no"},
                    "numericalFeatureColumns": [],
                    "solventColumn": "",
                },
            },
            "data": {"smiles": ["CCO", "CCC", "CCN", "CCCl"], "y": [1, 2, 3, 4]},
        }


class CalculationLimitTests(CalculationTestCase):
    def test_regression_refuses_too_many_trees(self):
        for method in ("RandomForest", "ExtraTrees"):
            with self.subTest(method=method):
                self.assertRefused(
                    self.post(self.model_view("regression", method, 1001)), "n_estimators"
                )

    def test_regression_refuses_too_many_iterations(self):
        self.assertRefused(self.post(self.model_view("regression", "MLP", 5001)), "max_iter")

    def test_classification_refuses_too_many_trees_and_iterations(self):
        for method, name, value in (
            ("RandomForest", "n_estimators", 1001),
            ("ExtraTrees", "n_estimators", 1001),
            ("MLP", "max_iter", 5001),
        ):
            with self.subTest(method=method):
                self.assertRefused(
                    self.post(self.model_view("classification", method, value)), name
                )

    def test_regression_accepts_the_largest_allowed_value(self):
        response = self.post(self.model_view("regression", "MLP", 5000))
        self.assertEqual(response.status_code, 200, response.content)

    def test_mlp_refuses_too_large_networks(self):
        for settings, name in (
            ({"max_iter": 5001}, "max_iter"),
            ({"n_layers": 11}, "n_layers"),
            ({"n_layers": 1, "layer_1": 1001}, "layer_1"),
        ):
            with self.subTest(name=name):
                view = {
                    "view": {
                        "type": "mlp",
                        "settings": {
                            "metric": "Parity Plot",
                            "featureColumns": ["x"],
                            "targetColumn": "y",
                            **settings,
                        },
                    },
                    "data": {"x": [1, 2, 3, 4], "y": [2, 4, 6, 8]},
                }
                self.assertRefused(self.post(view), name)

    def test_histogram_refuses_too_many_bins(self):
        view = {
            "view": {"type": "histogram", "settings": {"targetColumns": ["x"], "bins": 1001}},
            "data": {"x": [1, 2, 3, 4]},
        }
        self.assertRefused(self.post(view), "bins")

    def test_pie_refuses_too_many_bins(self):
        # The fractions must not be cut to 0 and 1000 first.
        for bins in (1001, -1, -0.5, 1000.9):
            with self.subTest(bins=bins):
                self.assertRefused(self.post(self.pie([1, 2, 3, 4], bins)), "bins")

    def test_pie_still_takes_zero_and_the_largest_number_of_bins(self):
        for bins in (0, 1000):
            with self.subTest(bins=bins):
                response = self.post(self.pie([1, 2, 3, 4], bins))
                self.assertEqual(response.status_code, 200, response.content)

    def test_pie_of_text_does_not_use_the_bins(self):
        response = self.post(self.pie(["a", "b", "b"], 5000))
        self.assertEqual(response.status_code, 200, response.content)

    def test_regression_refuses_folds_out_of_range(self):
        for folds in (1, 101):
            with self.subTest(folds=folds):
                view = self.model_view("regression", "Linear", 0)
                view["view"]["settings"]["cvmethodArg"] = folds
                self.assertRefused(self.post(view), "n_splits")

    def test_gaussian_process_refuses_divisions_out_of_range(self):
        for number in (9, 501):
            with self.subTest(number=number):
                self.assertRefused(self.post(self.gaussian_process(4, number)), "numberOfElements")

    def test_gaussian_process_accepts_the_largest_number_of_divisions(self):
        response = self.post(self.gaussian_process(4, 500))
        self.assertEqual(response.status_code, 200, response.content)

    def test_monte_cat_refuses_iterations_the_form_does_not_offer(self):
        for model, iterations in (
            ("Random Forest", 49),
            ("Random Forest", 101),
            ("Linear", 99),
            ("Linear", 1001),
            ("Support Vector Regression", 1001),
        ):
            with self.subTest(model=model, iterations=iterations):
                self.assertRefused(self.post(self.monte_cat(model, iterations)), "iterations")

    def test_monte_cat_accepts_the_fewest_iterations(self):
        response = self.post(self.monte_cat("Linear", 100))
        self.assertEqual(response.status_code, 200, response.content)

    def test_optimizer_refuses_too_many_trials_and_folds(self):
        for name, value in (
            ("trials", 0),
            ("trials", 101),
            ("CVsplits", 1),
            ("CVsplits", 21),
            ("CVrepeats", 0),
            ("CVrepeats", 11),
        ):
            with self.subTest(name=name, value=value):
                view = self.molecules("optimizer", "Morgan_fingerprints", 1024, 2)
                view["view"]["settings"].update(
                    {"MLmethod": "SVR", "trials": 1, "CVsplits": 2, "CVrepeats": 1, name: value}
                )
                # The study itself must not start.
                with mock.patch("analysis.api.utils.optimizer.launch_study") as study:
                    self.assertRefused(self.post(view), name)
                study.assert_not_called()

    def test_descriptors_refuse_sizes_out_of_range(self):
        for method, arg1, arg2, name in (
            ("Morgan_fingerprints", 4097, 2, "nBits"),
            ("Morgan_fingerprints", 1024, 11, "radius"),
            ("Morgan_fingerprints", 1024, -1, "radius"),
            ("Avalon", 0, 2, "nBits"),
            ("Circus", 0, 11, "upper"),
            ("Linear_fragments", 11, 5, "lower"),
        ):
            with self.subTest(method=method, name=name):
                self.assertRefused(
                    self.post(self.molecules("descriptors", method, arg1, arg2)), name
                )

    def test_descriptors_refuse_lower_above_upper(self):
        self.assertRefused(self.post(self.molecules("descriptors", "Circus", 3, 2)), "Lower")

    def test_descriptors_accept_the_largest_size(self):
        response = self.post(self.molecules("descriptors", "Morgan_fingerprints", "4096", "2"))
        self.assertEqual(response.status_code, 200, response.content)


class RowLimitTests(CalculationTestCase):
    """The number of rows, with small limits so that the tests stay fast."""

    def test_every_shape_of_data_is_counted(self):
        self.assertEqual(limits.MAX_ROWS, 20000)
        shapes = {
            "columns": {"x": [1, 2, 3, 4]},
            "columns by index": {"x": {"0": 1, "1": 2, "2": 3, "3": 4}},
            "columns with different indexes": {"x": {"0": 1, "1": 2}, "y": {"2": 3, "3": 4}},
            "values": [1, 2, 3, 4],
            "records": [{"x": 1}, {"x": 2}, {"x": 3}, {"x": 4}],
            "links": {"linkList": [{"sn": 1, "tn": i} for i in range(4)]},
            "whole table": {
                "main": {"schema": {"fields": []}, "data": [{"x": i} for i in range(4)]}
            },
        }
        for shape, data in shapes.items():
            view = {"view": {"type": "pairwise-correlation", "settings": {}}, "data": data}
            with self.subTest(shape=shape):
                with mock.patch.object(limits, "MAX_ROWS", 3):
                    self.assertRefused(self.post(view), "rows")
                with mock.patch.object(limits, "MAX_ROWS", 4):
                    self.assertEqual(limits.count_request_rows(view), 4)

    def test_tables_taken_from_another_view_are_counted(self):
        table = {"header": ["x", "y"], "data": {str(i): [i, i] for i in range(4)}}
        for view_type, key in (
            ("monteCat", "featureEngineeringDS"),
            ("featureEngineering", "propertyConversionDS"),
        ):
            view = {"view": {"type": view_type, "settings": {key: table}}, "data": {}}
            with self.subTest(view_type=view_type), mock.patch.object(limits, "MAX_ROWS", 3):
                self.assertRefused(self.post(view), "rows")

    def test_gaussian_process_has_its_own_limit(self):
        self.assertEqual(limits.MAX_ROWS_GAUSSIAN_PROCESS, 2000)
        with mock.patch.object(limits, "MAX_ROWS_GAUSSIAN_PROCESS", 5):
            self.assertRefused(self.post(self.gaussian_process(6)), "rows")
            self.assertRefused(self.post(self.gaussian_process(6, route="x")), "rows")
            self.assertEqual(self.post(self.gaussian_process(5)).status_code, 200)

    def test_kernel_ridge_has_its_own_limit(self):
        self.assertEqual(limits.MAX_ROWS_KERNEL_RIDGE, 5000)
        with mock.patch.object(limits, "MAX_ROWS_KERNEL_RIDGE", 3):
            view = self.model_view("regression", "KernelRidge", 0)
            view["view"]["settings"]["methodArguments"]["arg1"] = 1
            self.assertRefused(self.post(view), "rows")
            self.assertEqual(self.post(self.model_view("regression", "Linear", 0)).status_code, 200)

    def test_saving_a_model_is_refused_the_same_way(self):
        view = self.model_view("regression", "Linear", 0)
        body = {
            "name": "m",
            "overwrite": False,
            "id": None,
            "viewSettings": {**view, "newValues": view["view"]["settings"]},
        }
        url = reverse("prediction:models-api-create-with-param")
        with mock.patch.object(limits, "MAX_ROWS", 3):
            self.assertRefused(self.api.post(url, body, format="json"), "rows")
        self.assertEqual(self.api.post(url, body, format="json").status_code, 200)

    def test_saving_an_optimized_model_refuses_too_many_trees(self):
        view = self.molecules("optimizer", "Morgan_fingerprints", 1024, 2)
        view["view"]["params"] = {"method": "RFR", "scaling": "not_scaled", "n_estimators": 1001}
        body = {
            "name": "m",
            "overwrite": False,
            "id": None,
            "viewSettings": {**view, "newValues": view["view"]["settings"]},
        }
        url = reverse("prediction:models-api-create-with-param")
        self.assertRefused(self.api.post(url, body, format="json"), "n_estimators")
        view["view"]["params"]["n_estimators"] = 10
        self.assertEqual(self.api.post(url, body, format="json").status_code, 200)

    def test_prediction_refuses_too_many_molecules(self):
        model = PretrainedModel(metadata={"input_type": "SMILES"})
        with mock.patch.object(limits, "MAX_ROWS", 3):
            form = PredictionForm({"SMILES": "CCO\n" * 4}, instance=model)
            self.assertFalse(form.is_valid())
            self.assertIn("rows", str(form.errors["SMILES"]))
            self.assertTrue(PredictionForm({"SMILES": "CCO\n" * 3}, instance=model).is_valid())


class ImageLimitTests(SmokeTestCase):
    LOGGER = "analysis.api.utils.scikit_image_manip"
    # The text of an error can hold a part of the image.
    SECRET = "bytes of the image"
    # Every edit the view offers, except the one used here.
    OFF = (
        "CVSegmentationEnabled",
        "circleFrameEnabled",
        "colorTintEnabled",
        "contourFindingEnabled",
        "convexHullEnabled",
        "denoiseEnabled",
        "edgeDetectEnabled",
        "enhanceContrastEnabled",
        "erosionEnabled",
        "flipEnabled",
        "flipHorizontallyEnabled",
        "flipVerticallyEnabled",
        "florescentColorsEnabled",
        "gammaChangeEnabled",
        "grayscaleEnabled",
        "hueSatValEnabled",
        "objectDetectionEnabled",
        "ragThresholdEnabled",
        "regionMaxFilterEnabled",
        "ridgeDetectionEnabled",
        "rotateEnabled",
        "sharpenEnabled",
        "skeletonizeEnabled",
        "swirlEnabled",
        "switchColorEnabled",
        "thresholdingEnabled",
    )

    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    @staticmethod
    def image(width, height):
        out = BytesIO()
        Image.new("RGB", (width, height), "red").save(out, "PNG")
        return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode()

    def edit(self, image, **options):
        settings = {
            "isEnabled": True,
            "applyToCurrentEnable": False,
            "invertEnabled": True,
            **dict.fromkeys(self.OFF, False),
            **options,
        }
        view = {
            "view": {"type": "imageView", "settings": {"options": {"skImg": settings}}},
            "data": {"origin": image, "manipVer": ""},
        }
        return self.api.post(reverse(URL), view, format="json")

    def test_large_images_are_refused(self):
        self.assertEqual(limits.MAX_IMAGE_PIXELS, 25_000_000)
        with mock.patch.object(limits, "MAX_IMAGE_PIXELS", 100):
            response = self.edit(self.image(11, 10))
            self.assertEqual(response.status_code, 400, response.content)
            self.assertIn("pixels", str(response.json()["detail"]))
            self.assertEqual(self.edit(self.image(10, 10)).status_code, 200)

    def test_large_reference_images_are_refused(self):
        with mock.patch.object(limits, "MAX_IMAGE_PIXELS", 100):
            response = self.edit(
                self.image(10, 10),
                matchHistogramEnabled=True,
                matchHistogramReferenceData=self.image(11, 10),
            )
        self.assertEqual(response.status_code, 400, response.content)
        self.assertIn("pixels", str(response.json()["detail"]))

    def test_an_image_pillow_itself_refuses_gets_400(self):
        with mock.patch.object(Image, "MAX_IMAGE_PIXELS", 10):
            self.assertEqual(self.edit(self.image(11, 10)).status_code, 400)

    def test_failed_histogram_matching_is_a_warning_with_its_cause(self):
        with mock.patch("skimage.exposure.match_histograms", side_effect=ValueError(self.SECRET)):
            with self.assertLogs(self.LOGGER, "WARNING") as logs:
                self.edit(
                    self.image(10, 10),
                    matchHistogramEnabled=True,
                    matchHistogramReferenceData=self.image(10, 10),
                )
        self.assertEqual(len(logs.output), 1)
        self.assertIn("ValueError", logs.output[0])
        self.assertNotIn(self.SECRET, logs.output[0])

    def test_an_image_that_cannot_be_written_is_an_error(self):
        image = self.image(10, 10)
        with mock.patch.object(Image.Image, "save", side_effect=OSError(self.SECRET)):
            with self.assertLogs(self.LOGGER, "WARNING") as logs:
                response = self.edit(image)
        self.assertEqual(len(logs.output), 1)
        self.assertIn("OSError", logs.output[0])
        self.assertNotIn(self.SECRET, logs.output[0])
        # Not an empty image, as if the edit had worked.
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            ["The edited image could not be written. Try other settings."],
        )

    def test_an_image_that_jpeg_cannot_hold_is_written_as_png(self):
        save = Image.Image.save

        def fail_for_jpeg(image, out, file_format):
            if file_format == "JPEG":
                out.write(b"half a JPEG")
                raise OSError
            save(image, out, file_format)

        image = self.image(10, 10)
        with mock.patch.object(Image.Image, "save", fail_for_jpeg):
            edited = self.edit(image).json()["manipVer"]
        self.assertTrue(edited.startswith("data:image/png;base64,"))
        content = base64.b64decode(edited.split(",")[1])
        self.assertTrue(content.startswith(b"\x89PNG"), content[:20])


class AseDownloadTests(SmokeTestCase):
    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    def download(self, fmt):
        view = {
            "view": {
                "type": "ase",
                "settings": {
                    "options": {
                        "something": "download",
                        "download": {
                            "cell": [[5.6, 0, 0], [0, 5.6, 0], [0, 0, 5.6]],
                            "atoms": [11, 17],
                            "positions": [[0, 0, 0], [2.8, 2.8, 2.8]],
                            "pbc": [True] * 3,
                            "format": fmt,
                        },
                    }
                },
            }
        }
        return self.api.post(reverse(URL), view, format="json")

    def test_the_listed_formats_are_written(self):
        for fmt in (
            "cif",
            "xyz",
            "extxyz",
            "txt",
            "traj",
            "vasp",
            "poscar",
            "pdb",
            "json",
            "xsf",
            "png",
            "CIF",
        ):
            with self.subTest(fmt=fmt):
                response = self.download(fmt)
                self.assertEqual(response.status_code, 200, response.content)
                self.assertTrue(base64.b64decode(response.json()["file"]))

    def test_other_formats_are_refused(self):
        # ASE can write the first two; the empty one is an unfilled form.
        for fmt in ("html", "py", "cube", "", None):
            with self.subTest(fmt=fmt):
                response = self.download(fmt)
                self.assertEqual(response.status_code, 400, response.content)
                self.assertIn("format", str(response.json()["detail"]))


class AseUploadTests(SmokeTestCase):
    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)
        # Uploaded files are written to a temporary file for ASE to read.
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        previous, tempfile.tempdir = tempfile.tempdir, self.tmp.name
        self.addCleanup(setattr, tempfile, "tempdir", previous)

    def upload(self, name, content):
        view = {
            "view": {
                "type": "ase",
                "settings": {
                    "options": {
                        "something": "upload",
                        "upload": {
                            "name": name,
                            "buffer": base64.b64encode(content.encode()).decode(),
                        },
                    }
                },
            }
        }
        return self.api.post(reverse(URL), view, format="json")

    def test_a_cif_file_is_read_and_its_temporary_file_removed(self):
        response = self.upload("nacl.cif", CIF)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(sorted(response.json()["numbers"]), [11, 17])
        self.assertEqual(os.listdir(self.tmp.name), [])

    def test_a_poscar_without_extension_is_read(self):
        poscar = "NaCl\n1.0\n5.64 0 0\n0 5.64 0\n0 0 5.64\nNa Cl\n1 1\nDirect\n0 0 0\n0.5 0.5 0.5\n"
        response = self.upload("POSCAR", poscar)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(sorted(response.json()["numbers"]), [11, 17])

    def test_other_formats_are_refused(self):
        # A format ASE can read but that is not on the list.
        for name in ("structure.gpaw-out", "structure.py", "structure"):
            with self.subTest(name=name):
                response = self.upload(name, CIF)
                self.assertEqual(response.status_code, 400, response.content)
                self.assertIn("format", str(response.json()["detail"]))
        self.assertEqual(os.listdir(self.tmp.name), [])
