"""The pages take their pictures from the app itself.

A picture on another site disappears when that site changes, and tells that
site who uses the app (#162).
"""

import re

from django.test import SimpleTestCase

from .test_appctl import REPO_ROOT

EXTERNAL_IMAGE = re.compile(r"""<img\b[^>]*?\bsrc\s*=\s*{?\s*["'`](?P<url>(?:https?:)?//[^"'`]+)""")


class FrontendImagesTest(SimpleTestCase):
    def test_no_image_comes_from_another_site(self):
        sources = [
            path
            for pattern in (
                "assets/js/**/*.js",
                "assets/js/**/*.jsx",
                "templates/**/*.html",
                "*/templates/**/*.html",
            )
            for path in REPO_ROOT.glob(pattern)
        ]
        self.assertTrue(sources, "no source file was found")
        external = sorted(
            (str(path.relative_to(REPO_ROOT)), match["url"])
            for path in sources
            for match in EXTERNAL_IMAGE.finditer(path.read_text(encoding="utf-8"))
        )
        self.assertEqual(external, [])
