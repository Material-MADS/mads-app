"""Limits on what one calculation request may ask of the server.

Calculations run in the web workers, and anyone can sign up, so sizes that
come from the request are bounded (design/calculations.md).
"""
import base64
import os
import tempfile

from django.urls import reverse
from rest_framework.test import APIClient

from .test_api import SmokeTestCase

URL = 'analysis:analysis-view-update'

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


class CalculationLimitTests(SmokeTestCase):

    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)

    def post(self, view):
        return self.api.post(reverse(URL), view, format='json')

    def assertRefused(self, response, name):
        self.assertEqual(response.status_code, 400, response.content)
        self.assertIn(name, str(response.json()['detail']))

    @staticmethod
    def model_view(view_type, method, arg2):
        return {
            'view': {
                'type': view_type,
                'settings': {
                    'featureColumns': ['x'],
                    'targetColumn': 'y',
                    'method': method,
                    'methodArguments': {'arg1': 0, 'arg2': arg2},
                    'cvmethod': 'KFold',
                    'cvmethodArg': 2,
                },
            },
            'data': {'x': [1, 2, 3, 4], 'y': [0, 1, 0, 1]},
        }

    def test_regression_refuses_too_many_trees(self):
        for method in ('RandomForest', 'ExtraTrees'):
            with self.subTest(method=method):
                self.assertRefused(
                    self.post(self.model_view('regression', method, 1001)), 'n_estimators')

    def test_regression_refuses_too_many_iterations(self):
        self.assertRefused(self.post(self.model_view('regression', 'MLP', 5001)), 'max_iter')

    def test_classification_refuses_too_many_trees_and_iterations(self):
        for method, name, value in (
                ('RandomForest', 'n_estimators', 1001),
                ('ExtraTrees', 'n_estimators', 1001),
                ('MLP', 'max_iter', 5001)):
            with self.subTest(method=method):
                self.assertRefused(
                    self.post(self.model_view('classification', method, value)), name)

    def test_regression_accepts_the_largest_allowed_value(self):
        response = self.post(self.model_view('regression', 'MLP', 5000))
        self.assertEqual(response.status_code, 200, response.content)

    def test_mlp_refuses_too_large_networks(self):
        for settings, name in (
                ({'max_iter': 5001}, 'max_iter'),
                ({'n_layers': 11}, 'n_layers'),
                ({'n_layers': 1, 'layer_1': 1001}, 'layer_1')):
            with self.subTest(name=name):
                view = {
                    'view': {'type': 'mlp', 'settings': {
                        'metric': 'Parity Plot', 'featureColumns': ['x'],
                        'targetColumn': 'y', **settings}},
                    'data': {'x': [1, 2, 3, 4], 'y': [2, 4, 6, 8]},
                }
                self.assertRefused(self.post(view), name)

    def test_histogram_refuses_too_many_bins(self):
        view = {
            'view': {'type': 'histogram', 'settings': {'targetColumns': ['x'], 'bins': 1001}},
            'data': {'x': [1, 2, 3, 4]},
        }
        self.assertRefused(self.post(view), 'bins')


class AseUploadTests(SmokeTestCase):

    def setUp(self):
        super().setUp()
        self.api = APIClient()
        self.api.force_authenticate(self.owner)
        # Uploaded files are written to a temporary file for ASE to read.
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        previous, tempfile.tempdir = tempfile.tempdir, self.tmp.name
        self.addCleanup(setattr, tempfile, 'tempdir', previous)

    def upload(self, name, content):
        view = {'view': {'type': 'ase', 'settings': {'options': {
            'something': 'upload',
            'upload': {'name': name, 'buffer': base64.b64encode(content.encode()).decode()},
        }}}}
        return self.api.post(reverse(URL), view, format='json')

    def test_a_cif_file_is_read_and_its_temporary_file_removed(self):
        response = self.upload('nacl.cif', CIF)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(sorted(response.json()['numbers']), [11, 17])
        self.assertEqual(os.listdir(self.tmp.name), [])

    def test_a_poscar_without_extension_is_read(self):
        poscar = 'NaCl\n1.0\n5.64 0 0\n0 5.64 0\n0 0 5.64\nNa Cl\n1 1\nDirect\n0 0 0\n0.5 0.5 0.5\n'
        response = self.upload('POSCAR', poscar)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(sorted(response.json()['numbers']), [11, 17])

    def test_other_formats_are_refused(self):
        # A format ASE can read but that is not on the list.
        for name in ('structure.gpaw-out', 'structure.py', 'structure'):
            with self.subTest(name=name):
                response = self.upload(name, CIF)
                self.assertEqual(response.status_code, 400, response.content)
                self.assertIn('format', str(response.json()['detail']))
        self.assertEqual(os.listdir(self.tmp.name), [])
