"""A webpack loader for tests that renders no bundles.

Templates call {% render_bundle %}, which needs the stats files written by a
frontend build. Tests use this loader so they can run without one. It does not
check that a real build matches the templates.
"""
from webpack_loader.loader import WebpackLoader


class NoBundleWebpackLoader(WebpackLoader):

    def get_bundle(self, bundle_name):
        return []
