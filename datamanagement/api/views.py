#=================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Serverside (Django) Provided rest api for the 'datamanagement' page involving
#              views
# ------------------------------------------------------------------------------------------------
# Notes:  This is one of the REST API part of the serverside module that allows the user to
#         interact with the 'datamanagement' interface of the website. (DB & server Python methods)
# ------------------------------------------------------------------------------------------------
# References: Django platform libraries and rest framework libs and 'datamanagement' folder's
#             'models', and api's 'serializers' and 'permissions'
#=================================================================================================

#-------------------------------------------------------------------------------------------------
# Import required Libraries
#-------------------------------------------------------------------------------------------------
from rest_framework.generics import (
    ListCreateAPIView,
    RetrieveUpdateDestroyAPIView
)
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DataSource
from .serializers import DataSourceSerializer
from .permissions import IsOwnerOrReadOnly

#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
class DataSourceFilteredLookupMixin(object):

    def get_queryset(self):
        return DataSource.visible_to(self.request.user)
#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
class DataSourceCreateAPIView(
    # PermissionRequiredMixin,
    DataSourceFilteredLookupMixin,
    ListCreateAPIView
):
    # permission_required = 'datamanagement.list_datasources'
    # queryset = DataSource.objects.all()
    permission_classes = (permissions.IsAuthenticatedOrReadOnly, )
    serializer_class = DataSourceSerializer
    lookup_field = 'id'
#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
class DataSourceRetrieveUpdateDestroyAPIView(
    DataSourceFilteredLookupMixin,
    RetrieveUpdateDestroyAPIView
):
    # queryset = DataSource.objects.all()
    # permission_required = 'datamanagement.change_datasource'
    permission_classes = (
        permissions.IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    )
    serializer_class = DataSourceSerializer
    lookup_field = 'id'
#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
class DataSourceContentsAPIView(
    APIView
):
    permission_classes = (
        permissions.IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    )

    def get(self, request, format=None):
        """
        Return the content of a datasource.
        """
        # content =
        return ''
#-------------------------------------------------------------------------------------------------
