"""Predicting with a saved model, including models this server cannot load.

Models are saved with pickle. A model saved with an older scikit-learn may
refer to modules that no longer exist (sklearn.ensemble.forest) or store its
trees in another layout; loading it raised, and the page answered 500.
"""
import io

import joblib
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from sklearn.linear_model import LinearRegression

from .base import PASSWORD, SmokeTestCase

# A pickle of a class from a module that scikit-learn 0.24 renamed.
REMOVED_MODULE = b'csklearn.ensemble.forest\nRandomForestRegressor\n)\x81.'


def model_file(model):
    buffer = io.BytesIO()
    joblib.dump(model, buffer)
    return SimpleUploadedFile('model.pkl', buffer.getvalue())


class PredictionTests(SmokeTestCase):
    def setUp(self):
        super().setUp()
        self.client.login(email='owner@example.com', password=PASSWORD)
        self.url = reverse('prediction:model-detail', kwargs={'id': self.pmodel.id})

    def use_file(self, upload):
        self.pmodel.file = upload
        self.pmodel.save()

    def test_a_current_model_predicts(self):
        self.use_file(model_file(LinearRegression().fit([[1], [2], [3]], [2, 4, 6])))

        response = self.client.post(self.url, {'x': '4'})

        self.assertEqual(response.status_code, 200)
        self.assertAlmostEqual(response.context['outputs']['value'], 8.0)

    def test_a_model_from_an_older_scikit_learn_is_explained(self):
        self.use_file(SimpleUploadedFile('old.pkl', REMOVED_MODULE))

        response = self.client.post(self.url, {'x': '4'})

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'could not be loaded')
        self.assertContains(response, 'Train and save the model again')

    def test_a_file_that_is_not_a_model_is_explained(self):
        # setUp saves 'not a real model' as the file.
        response = self.client.post(self.url, {'x': '4'})

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'could not be loaded')
