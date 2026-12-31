# =================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Serverside (Django) rest api utils for the 'Analysis' page providing access to all
#              available serverside components
# ------------------------------------------------------------------------------------------------
# Notes:  This is sort of the entry of the REST API parts of the 'analysis' interface of the
#         website that allows serverside work for the available components.
# ------------------------------------------------------------------------------------------------
# References: logging libs and all connected serverside available components
# =================================================================================================

# -------------------------------------------------------------------------------------------------
# Import required Libraries
# -------------------------------------------------------------------------------------------------

from . import limits
from .ase import get_ase
from .cads_component_template import get_cads_component_template_stuff
from .cadsies import get_cadsies_stuff
from .catalyst_gene import get_catalyst_gene
from .classification import get_classification
from .clustering import get_clusters
from .custom import get_custom
from .descriptors import get_descriptors
from .feature_assignment import get_feature_assignment
from .feature_engineering import get_feature_engineering
from .feature_importance import get_feature_importance
from .gaussian_process import get_gaussian_process
from .histogram import get_histograms
from .mlp import get_mlp
from .monte_cat import get_monte_cat
from .network_analysis import get_network_analysis
from .node_graph import get_node_graph
from .optimizer import get_model, get_model_rebuild
from .pairwise_correlation import get_pairwise_correlation
from .pie import get_pie
from .regression import get_regression
from .scatter3D import get_scatter3D
from .scikit_image_manip import get_scikit_image_manip
from .smiles_table import get_mol_svg
from .statistics import get_statistics
from .timing import run_and_log

# -------------------------------------------------------------------------------------------------


processor_map = {
    "moltable": get_mol_svg,
    "histogram": get_histograms,
    "feature-importance": get_feature_importance,
    "clustering": get_clusters,
    "regression": get_regression,
    "descriptors": get_descriptors,
    "optimizer": get_model,
    "optimizer_model": get_model_rebuild,
    "optimizerClassification": get_model,
    "optimizerClassification_model": get_model_rebuild,
    "classification": get_classification,
    "pairwise-correlation": get_pairwise_correlation,
    "pie": get_pie,
    "scatter3D": get_scatter3D,
    "statistics": get_statistics,
    "custom": get_custom,
    "imageView": get_scikit_image_manip,
    "nodeGraph": get_node_graph,
    "gaussianProcess": get_gaussian_process,
    "cadsies": get_cadsies_stuff,
    "networkAnalysis": get_network_analysis,
    "featureEngineering": get_feature_engineering,
    "monteCat": get_monte_cat,
    "featureAssignment": get_feature_assignment,
    "catalystGene": get_catalyst_gene,
    "ase": get_ase,
    "mlp": get_mlp,
    "cads_component_template": get_cads_component_template_stuff,
}

# What the page may ask for. The "..._model" entries build a model for the
# prediction API (get_model below).
VIEW_TYPES = frozenset(name for name in processor_map if not name.endswith("_model"))

# These return the result and the fitted model.
WITH_MODEL = frozenset(
    ["regression", "classification", "optimizer", "optimizerClassification", "mlp"]
)


# -------------------------------------------------------------------------------------------------
def process_view(data):
    """Calculate a view."""
    view_type = data["view"]["type"]

    def calculate():
        result = processor_map[view_type](data)
        return result[0] if view_type in WITH_MODEL else result

    return _run("view", data, calculate)


def _run(task, data, calculate):
    rows = limits.count_request_rows(data)
    view_type = data["view"]["type"]
    known = isinstance(view_type, str) and view_type in VIEW_TYPES

    def check_and_calculate():
        limits.check_rows(rows, limits.MAX_ROWS)
        return calculate()

    return run_and_log(task, view_type if known else "unknown", rows, check_and_calculate)


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
def get_model(data):
    """Build the model to save for a view."""

    def calculate():
        if data["view"]["type"] in ["optimizer", "optimizerClassification"]:
            data["view"]["type"] = "optimizer_model"
        _, model = processor_map[data["view"]["type"]](data)
        return model

    return _run("save-model", data, calculate)


# -------------------------------------------------------------------------------------------------
