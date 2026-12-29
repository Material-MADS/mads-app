# =================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q2 2025
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
#          Philippe Gantzer (for predictions of models issued by Optimizer components) [2024-]
# ________________________________________________________________________________________________
# Description: Serverside (Django) Provided rest api for the 'Prediction' page involving
#              views
# ------------------------------------------------------------------------------------------------
# Notes:  This is one of the REST API part of the serverside module that allows the user to
#         interact with the 'prediction' interface of the website. (DB and server Python methods)
# ------------------------------------------------------------------------------------------------
# References: Django platform libraries and rest framework, logging, joblib, tempfile libs and
#             'prediction' folder's 'models', 'api' subfolder's 'serializers' and 'permissions'
#             and 'analysis' folder's subfolder 'api' folder's 'utils'
# =================================================================================================

# -------------------------------------------------------------------------------------------------
# Import required Libraries
# -------------------------------------------------------------------------------------------------
import logging
import tempfile

import joblib
import sklearn
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db.models import Q
from doptools import ComplexFragmentor
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ParseError
from rest_framework.response import Response
from sklearn.pipeline import Pipeline

from analysis.api.utils.processor import get_model

from ..models import PretrainedModel
from .permissions import IsOwnerOrReadOnly
from .serializers import PretrainedModelSerializer, PretrainedModelSimpleSerializer

logger = logging.getLogger(__name__)

# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
def build_model(data):
    """Build the model to save, or answer 400 if its settings are refused."""
    try:
        return get_model(data)
    except ValueError as error:
        raise ParseError(str(error)) from error


def new_metadata(view_settings):
    """Describe the inputs and outputs of a model, and what it was made with.

    Models are pickles, which only the scikit-learn version that saved them
    reads for sure, so the version is kept with the model.
    """
    columns = view_settings["newValues"]
    is_optimizer = view_settings["view"]["type"] in ("optimizer", "optimizerClassification")
    return {
        "inports": [{"name": c} for c in columns["featureColumns"]],
        "outports": [{"name": columns["targetColumn"]}],
        "input_type": "SMILES" if is_optimizer else "descriptors_values",
        "versions": {"scikit-learn": sklearn.__version__},
    }


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class PretrainedModelFilteredLookupMixin(object):
    def get_queryset(self):
        # Fetch only accessible data sources
        queryset = PretrainedModel.objects.all()

        u = self.request.user
        g = list(u.groups.all())

        if u.is_anonymous:
            return PretrainedModel.objects.filter(
                accessibility=PretrainedModel.ACCESSIBILITY_PUBLIC
            )

        queryset = queryset.filter(
            Q(owner=u)
            | Q(accessibility=PretrainedModel.ACCESSIBILITY_PUBLIC)
            | (
                Q(accessibility=PretrainedModel.ACCESSIBILITY_INTERNAL)
                & (Q(shared_users__in=[u]) | Q(shared_groups__in=g))
            )
        ).distinct()

        return queryset


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class PretrainedModelAPIViewSet(
    PretrainedModelFilteredLookupMixin,
    viewsets.ModelViewSet,
):
    """
    This viewset automatically provides `list`, `create`, `retrieve`,
    `update` and `destroy` actions.

    Additionally we also provide an extra `test` action.
    """

    queryset = PretrainedModel.objects.all()
    serializer_class = PretrainedModelSerializer
    permission_classes = (
        # permissions.IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    )

    def get_serializer_class(self):
        if self.action == "list" or self.action == "owned":
            return PretrainedModelSimpleSerializer
        # if self.action == 'retrieve':
        #     return WorkspaceSimpleSerializer
        return PretrainedModelSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=False, permission_classes=[permissions.IsAuthenticated])
    def owned(self, request):
        owned_models = PretrainedModel.objects.all().filter(owner=request.user)

        serializer = self.get_serializer(owned_models, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["post"])
    def create_with_param(self, request, *args, **kwargs):
        logger.info("create new model")

        data = request.data

        viewSettings = data["viewSettings"]
        metadata = new_metadata(viewSettings)

        pm = PretrainedModel()
        pm.name = data["name"]
        pm.owner = request.user

        # file
        arg_get_model = {
            "data": viewSettings["data"],
            "view": viewSettings["view"],
        }
        if "params" in viewSettings["view"].keys():  # for optimizer component
            description = "Predicts: " + str(viewSettings["view"]["settings"]["targetColumn"])
            if "label encoding" in viewSettings["view"]["params"]:
                labels = viewSettings["view"]["params"].pop("label encoding")
                description += (
                    "\n"
                    + str(viewSettings["view"]["settings"]["targetColumn"])
                    + " encoding: "
                    + labels
                )
            description += (
                "\n Descriptors: "
                + str(viewSettings["view"]["settings"]["method"])
                + " ("
                + "; ".join(
                    str(v) for v in viewSettings["view"]["settings"]["methodArguments"].values()
                )
                + ")"
            )
            if viewSettings["view"]["settings"]["solventColumn"]:
                description += (
                    ", Solvent (" + viewSettings["view"]["settings"]["solventColumn"] + ")"
                )
            if viewSettings["view"]["settings"]["numericalFeatureColumns"]:
                description += (
                    ", Passthrough ("
                    + ", ".join(
                        str(v) for v in viewSettings["view"]["settings"]["numericalFeatureColumns"]
                    )
                    + ")"
                )
            description += "\n Parameters: " + ", ".join(
                "{}={}".format(*t) for t in viewSettings["view"]["params"].items()
            )
            pm.description = description
        model = build_model(arg_get_model)
        if metadata["input_type"] == "SMILES" and type(model) is Pipeline:
            if not isinstance(model[0], ComplexFragmentor):
                metadata["input_spec"] = ["SMILES"]
            else:
                metadata["input_spec"] = []
                for x in model[0].associator:
                    if x[0] == "numerical":
                        metadata["input_spec"] += x[1].get_feature_names()
                    else:
                        metadata["input_spec"].append(x[0])
        logger.info(model)
        with tempfile.TemporaryFile("w+b") as f:
            joblib.dump(model, f)
            f.seek(0)
            pm.file = SimpleUploadedFile("test.pkl", f.read())

        serializer = PretrainedModelSerializer(pm)
        pm.metadata = metadata
        pm.save()

        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def update_with_param(self, request, *args, **kwargs):
        logger.info("update model")
        data = request.data

        viewSettings = data["viewSettings"]
        metadata = new_metadata(viewSettings)

        pm = self.get_object()
        pm.name = data["name"]
        pm.owner = request.user
        pm.metadata = metadata

        # file
        arg_get_model = {
            "data": viewSettings["data"],
            "view": viewSettings["view"],
        }
        if "params" in viewSettings["view"].keys():  # for optimizer component
            description = "Predicts: " + str(viewSettings["view"]["settings"]["targetColumn"])
            if "label encoding" in viewSettings["view"]["params"]:
                labels = viewSettings["view"]["params"].pop("label encoding")
                description += (
                    "\n"
                    + str(viewSettings["view"]["settings"]["targetColumn"])
                    + " encoding: "
                    + labels
                )
            description += (
                "\n Descriptors: "
                + str(viewSettings["view"]["settings"]["method"])
                + " ("
                + "; ".join(
                    str(v) for v in viewSettings["view"]["settings"]["methodArguments"].values()
                )
                + ")"
            )
            if viewSettings["view"]["settings"]["solventColumn"]:
                description += (
                    ", Solvent (" + viewSettings["view"]["settings"]["solventColumn"] + ")"
                )
            if viewSettings["view"]["settings"]["numericalFeatureColumns"]:
                description += (
                    ", Passthrough ("
                    + ", ".join(
                        str(v) for v in viewSettings["view"]["settings"]["numericalFeatureColumns"]
                    )
                    + ")"
                )
            description += "\n Parameters: " + ", ".join(
                "{}={}".format(*t) for t in viewSettings["view"]["params"].items()
            )
            pm.description = description
        model = build_model(arg_get_model)
        if metadata["input_type"] == "SMILES" and type(model) is Pipeline:
            if not isinstance(model[0], ComplexFragmentor):
                metadata["input_spec"] = ["SMILES"]
            else:
                metadata["input_spec"] = []
                for x in model[0].associator:
                    if x[0] == "numerical":
                        metadata["input_spec"] += x[1].get_feature_names()
                    else:
                        metadata["input_spec"].append(x[0])
        logger.info(model)
        with tempfile.TemporaryFile("w+b") as f:
            joblib.dump(model, f)
            f.seek(0)

            pm.file = SimpleUploadedFile("test.pkl", f.read())

        serializer = PretrainedModelSerializer(pm)
        pm.metadata = metadata
        pm.save()

        return Response(serializer.data)


# -------------------------------------------------------------------------------------------------
