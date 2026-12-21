#=================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Serverside (Django) WSGI config for madsapp project.
# ------------------------------------------------------------------------------------------------
# Notes: It exposes the WSGI callable as a module-level variable named `application`.
# ------------------------------------------------------------------------------------------------
# References: Django
#=================================================================================================

#-------------------------------------------------------------------------------------------------
# Import required Libraries
#-------------------------------------------------------------------------------------------------
from django.conf import settings
from django.urls import include, path, re_path
from django.contrib import admin
from django.conf.urls.static import static
from django.views.generic import TemplateView

import django_js_reverse.views
import private_storage.urls
import datamanagement
from rest_framework.documentation import include_docs_urls
from rest_framework.schemas import get_schema_view
from rest_framework.views import exception_handler
from markdownx import urls as markdownx

from users import views

schema_view = get_schema_view(title='MADS APIs')

#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
urlpatterns = [

    re_path(r'^admin/', admin.site.urls),

    # for rest-auth
    re_path(r'^rest-auth/', include('rest_auth.urls')),

    re_path(r'^jsreverse/$', django_js_reverse.views.urls_js, name='js_reverse'),
    re_path('^private-media/', include(private_storage.urls)),

    # url(r'^$', TemplateView.as_view(template_name='exampleapp/itworks.html'), name='test'),
    re_path(r'^$', TemplateView.as_view(template_name='index.html'), name='home'),

    # markdownx
    re_path(r'^markdownx/', include(markdownx)),

    # Terms of services
    path('terms/', TemplateView.as_view(template_name='tos.html'), name='terms'),
]
#-------------------------------------------------------------------------------------------------

# from other apps
#-------------------------------------------------------------------------------------------------
urlpatterns += [
    re_path(r'^datamanagement/', include('datamanagement.urls', 'datamanagement')),
    re_path(r'^analysis/', include(('analysis.urls', 'analysis'),)),
    re_path(r'^prediction/', include(('prediction.urls', 'prediction'))),
    re_path(r'^docs-static/', include(('docs.urls', 'docs'))),
    re_path(r'^docs/', include_docs_urls(title='MADS APIs')),
    re_path(r'^more/', include(('more.urls', 'more'))),
    # url(r'^docs/', include(('docs.urls', 'docs'))),
]
#-------------------------------------------------------------------------------------------------

# Add Django site authentication urls (for login, logout, password management)
#-------------------------------------------------------------------------------------------------
urlpatterns += [
    re_path(r'^accounts/', include('django.contrib.auth.urls')),
]
#-------------------------------------------------------------------------------------------------

# For signup function
#-------------------------------------------------------------------------------------------------
if not settings.DISABLE_SIGNUP:
    urlpatterns += [
        re_path(r'^signup/$', views.signup, name='signup'),
        path('activate/<slug:uidb64>/<token>/',  views.activate, name='activate'),
    ]
#-------------------------------------------------------------------------------------------------

# for api authentication
#-------------------------------------------------------------------------------------------------
urlpatterns += [
    re_path(r'^api-auth/', include('rest_framework.urls',
                               namespace='rest_framework')),
]
#-------------------------------------------------------------------------------------------------

# Customize the Admin Interface
#-------------------------------------------------------------------------------------------------
admin.site.site_header = 'CADS Django Administration'
admin.site.site_title = 'CADS Admin'
admin.site.index_title = 'CADS Admin'
#-------------------------------------------------------------------------------------------------

#-------------------------------------------------------------------------------------------------
if settings.DEBUG:
    import debug_toolbar
    urlpatterns = [
        re_path(r'^__debug__/', include(debug_toolbar.urls)),
    ] + urlpatterns

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL,
                          document_root=settings.MEDIA_ROOT)
#-------------------------------------------------------------------------------------------------
