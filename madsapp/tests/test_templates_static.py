"""Every static file that a template names must exist.

With the manifest storage of production.py, {% static %} raises an error for a
missing file, so the whole page answers 500. The tests use another storage and
would not notice, for example when an upgraded package drops a file.
"""
import re

from django.contrib.staticfiles import finders
from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT


STATIC_TAG = re.compile(r"""{%\s*static\s+(['"])(?P<path>.+?)\1""")


class TemplateStaticFilesTest(SimpleTestCase):

    def test_static_files_in_templates_exist(self):
        templates = [
            *REPO_ROOT.glob('templates/**/*.html'),
            *REPO_ROOT.glob('*/templates/**/*.html'),
        ]
        used = {
            (str(template.relative_to(REPO_ROOT)), match['path'])
            for template in templates
            for match in STATIC_TAG.finditer(template.read_text())
            # Written by the frontend build; the browser tests cover them.
            if not match['path'].startswith('bundles/')
        }
        self.assertTrue(used, 'no {% static %} tag was found')
        missing = sorted(
            (template, path) for template, path in used if finders.find(path) is None)
        self.assertEqual(missing, [])
