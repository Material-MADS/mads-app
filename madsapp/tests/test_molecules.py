"""Molecule tables, which chython draws from SMILES.

chython asks for an old lxml, and pyproject.toml overrides that. chython loads
lxml when it is imported, so these tests also show that the two work together.
"""

import io

from chython import MRVRead, MRVWrite, smiles
from django.urls import reverse
from rest_framework.test import APIClient

from .base import SmokeTestCase


class MoleculeTableTests(SmokeTestCase):
    def test_draws_smiles_and_marks_what_it_cannot_read(self):
        api = APIClient()
        api.force_authenticate(self.owner)
        response = api.post(
            reverse("analysis:analysis-view-update"),
            {
                "view": {"type": "moltable", "settings": {"smiles_columns": ["mol"]}},
                "data": [{"mol": "c1ccccc1O", "y": 1}, {"mol": "not a molecule", "y": 2}],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.content[:300])
        phenol, unreadable = response.json()["data"]["data"]
        self.assertTrue(phenol["mol"].startswith("<svg"), phenol["mol"][:80])
        self.assertEqual(phenol["y"], 1)
        self.assertEqual(unreadable["mol"], "Not parsable not a molecule")


class ChythonXmlTests(SmokeTestCase):
    def test_reads_the_xml_it_writes(self):
        # The part of chython that uses lxml.
        out = io.StringIO()
        molecule = smiles("CCO")
        molecule.clean2d()
        with MRVWrite(out) as writer:
            writer.write(molecule)
        with MRVRead(io.BytesIO(out.getvalue().encode())) as reader:
            self.assertEqual([str(m) for m in reader], [str(molecule)])
