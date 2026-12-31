# =================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Serverside (Django) Provided rest api for the 'Analysis' page involving
#              views
# ------------------------------------------------------------------------------------------------
# Notes:  This is one of the REST API part of the serverside module that allows the user to
#         interact with the 'analysis' interface of the website. (DB and server Python methods)
# ------------------------------------------------------------------------------------------------
# References: Django platform libraries and rest framework, logging, sys libs and
#             'analysis' folder's 'models', 'api' subfolder's 'serializers' and 'permissions'
#             and 'utilz' folder's 'processor', 'users' folder's 'serializers'
# =================================================================================================

# -------------------------------------------------------------------------------------------------
# Import required Libraries
# -------------------------------------------------------------------------------------------------

from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ParseError
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.parsers import JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView

from users.serializers import CustomUserDetailsSerializer

from ..models import Workspace
from .permissions import IsOwnerOrReadOnly
from .serializers import WorkspaceSerializer, WorkspaceSimpleSerializer
from .utils.processor import VIEW_TYPES, process_view

# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class WorkspaceFilteredLookupMixin(object):
    def get_queryset(self):
        # Fetch only accessible data sources
        queryset = Workspace.objects.all()

        u = self.request.user
        g = list(u.groups.all())

        if u.is_anonymous:
            return Workspace.objects.filter(accessibility=Workspace.ACCESSIBILITY_PUBLIC)

        queryset = queryset.filter(
            Q(owner=u)
            | Q(accessibility=Workspace.ACCESSIBILITY_PUBLIC)
            | (
                Q(accessibility=Workspace.ACCESSIBILITY_INTERNAL)
                & (Q(shared_users__in=[u]) | Q(shared_groups__in=g))
            )
        ).distinct()

        return queryset


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class WorkspaceCreateAPIView(WorkspaceFilteredLookupMixin, ListCreateAPIView):
    permission_classes = (permissions.IsAuthenticatedOrReadOnly,)
    serializer_class = WorkspaceSerializer
    lookup_field = "id"


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class WorkspaceRetrieveUpdateDestroyAPIView(
    WorkspaceFilteredLookupMixin, RetrieveUpdateDestroyAPIView
):
    permission_classes = (
        permissions.IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    )
    serializer_class = WorkspaceSerializer
    lookup_field = "id"


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class DataSourceContentsAPIView(RetrieveUpdateDestroyAPIView):
    pass


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class WorkspaceAPIViewSet(
    WorkspaceFilteredLookupMixin,
    viewsets.ModelViewSet,
):
    """
    This viewset automatically provides `list`, `create`, `retrieve`,
    `update` and `destroy` actions, and `owned` lists the user's own workspaces.
    """

    queryset = Workspace.objects.all()
    serializer_class = WorkspaceSerializer
    permission_classes = (IsOwnerOrReadOnly,)

    def get_serializer_class(self):
        if self.action == "list" or self.action == "owned":
            return WorkspaceSimpleSerializer
        return WorkspaceSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=False, permission_classes=[permissions.IsAuthenticated])
    def owned(self, request):
        owned_workspaces = Workspace.objects.all().filter(owner=request.user)

        serializer = self.get_serializer(owned_workspaces, many=True)
        return Response(serializer.data)


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class ViewUpdateAPIs(APIView):
    # No permission_classes: the default (IsAuthenticated) applies.
    # Calculations use the server's CPU and memory, so they need a login;
    # saved views keep their results, so public workspaces still show
    # without this API (design/access-control.md).
    parser_classes = (JSONParser,)

    def handle_exception(self, exc):
        try:
            return super(ViewUpdateAPIs, self).handle_exception(exc)
        except (TypeError, ValueError):
            content = {"detail": exc.args}
            return Response(content, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request):
        return Response({"test": "bbb"})

    def post(self, request):
        view = request.data.get("view") if isinstance(request.data, dict) else None
        view_type = view.get("type") if isinstance(view, dict) else None
        if not isinstance(view_type, str) or view_type not in VIEW_TYPES:
            raise ParseError("The request has no known view type.")

        result = process_view(request.data)

        if "status" in result.keys() and result["status"].startswith("error"):
            return Response(result, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(result)


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class CurrentUserView(APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        serializer = CustomUserDetailsSerializer(request.user)
        return Response(serializer.data)


# -------------------------------------------------------------------------------------------------
