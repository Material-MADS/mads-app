# https://docs.djangoproject.com/en/1.10/ref/settings/

# =================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Serverside (Django) web application setttings for this deployment mode [base]
# ------------------------------------------------------------------------------------------------
# Notes:  This is a deployment settings file for the website.
# ------------------------------------------------------------------------------------------------
# References: os and 3rd party libs
# =================================================================================================

# -------------------------------------------------------------------------------------------------
# Import required Libraries
# -------------------------------------------------------------------------------------------------
import os

from decouple import config


BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def base_dir_join(*args):
    return os.path.join(BASE_DIR, *args)


SITE_ID = 1

SECURE_HSTS_PRELOAD = True

DEBUG = True

ADMINS = (("Admin", "material.mads@gmail.com"),)
# ADMINS = (("Admin", "cads.team@sci.hokudai.ac.jp"),)

AUTH_USER_MODEL = "users.User"

ALLOWED_HOSTS = []

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# UPLOAD LIMITS (10MB)   ...5242880 (5MB)
FILE_UPLOAD_MAX_MEMORY_SIZE = 10485760
# The request body without uploaded files. Calculations and saved models get
# their data as JSON in it, so it is as large as client_max_body_size in
# nginx.conf.example. Django's default is 2.5 MB.
DATA_UPLOAD_MAX_MEMORY_SIZE = 10485760

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # rest framework
    "rest_framework",
    "rest_framework.authtoken",
    # 'upload_form',
    "django_tables2",
    "django_filters",
    "crispy_forms",
    "markdownx",
    "guardian",
    # 'rules',
    "rules.apps.AutodiscoverRulesConfig",
    "datamanagement.apps.DatamanagementConfig",
    "analysis.apps.AnalysisConfig",
    "prediction.apps.PredictionConfig",
    "docs.apps.DocsConfig",
    "more.apps.MoreConfig",
    "private_storage",
    "django_js_reverse",
    "django_vite",
    "corsheaders",
    "crequest",
    "common",
    "users",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",  # CORS check when deployment
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "crequest.middleware.CrequestMiddleware",
]

ROOT_URLCONF = "madsapp.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [base_dir_join("templates")],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "madsapp.context_processors.export_vars",
            ],
        },
    },
]


WSGI_APPLICATION = "madsapp.wsgi.application"

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

LANGUAGE_CODE = "en-us"

TIME_ZONE = "Asia/Tokyo"

USE_I18N = True

USE_TZ = True

STATICFILES_DIRS = (base_dir_join("assets"),)

# Frontend bundles, built by Vite into assets/bundles (see vite.config.mjs).
# In dev mode the pages load the modules from the Vite dev server instead.
DJANGO_VITE = {
    "default": {
        "dev_mode": False,
        "dev_server_port": 3000,
        "manifest_path": base_dir_join("assets/bundles/manifest.json"),
        "static_url_prefix": "bundles",
    },
}

# Celery
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"


# For django-guardian and rules
AUTHENTICATION_BACKENDS = (
    "rules.permissions.ObjectPermissionBackend",
    "guardian.backends.ObjectPermissionBackend",
    "django.contrib.auth.backends.ModelBackend",
)

# Redirect to home URL after login (Default redirects to /accounts/profile/)
LOGIN_REDIRECT_URL = "/"


REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework.authentication.SessionAuthentication",
        "rest_framework.authentication.TokenAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    # Without the browsable API, which is for developers.
    "DEFAULT_RENDERER_CLASSES": ("rest_framework.renderers.JSONRenderer",),
}

CORS_ORIGIN_WHITELIST = ("http://localhost:4200",)

MARKDOWNX_MARKDOWNIFY_FUNCTION = "markdownx.utils.markdownify"


DISABLE_SIGNUP = config("APP_DISABLE_SIGNUP") == "True"

MAX_FILE_SIZE = config("MAX_FILE_SIZE")

# --- Site News (Google Doc embed)
NEWS_IFRAME_URL = config("NEWS_IFRAME_URL", default="")
NEWS_VIEW_URL = config("NEWS_VIEW_URL", default="")

# -------------------------------------------------------------------------------------------------
