#=================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Serverside (Django) web application setttings for this deployment mode [test]
# ------------------------------------------------------------------------------------------------
# Notes:  This is a deployment settings file for the website.
# ------------------------------------------------------------------------------------------------
# References: base settings
#=================================================================================================

#-------------------------------------------------------------------------------------------------
# Import required Libraries
#-------------------------------------------------------------------------------------------------
import atexit
import os
import shutil
import tempfile

from dj_database_url import parse as db_url

# base.py reads these without defaults. Fixed values keep the tests independent
# of the shell and of .env.
os.environ['APP_DISABLE_SIGNUP'] = 'False'
os.environ['MAX_FILE_SIZE'] = '10485760'
os.environ['MAX_PRIVATE_DATA_FILES'] = '10'

from .base import *  # noqa: F403

#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
SECRET_KEY = 'test'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': base_dir_join('db.sqlite3'),
    }
}

# CI also runs the tests on PostgreSQL, the database of the servers. A name of
# its own, so that a DATABASE_URL in a developer's .env is never used here.
if os.environ.get('TEST_DATABASE_URL'):
    DATABASES['default'] = db_url(os.environ['TEST_DATABASE_URL'])
    DATABASES['default']['ATOMIC_REQUESTS'] = True  # as in production.py

STATIC_ROOT = base_dir_join('staticfiles')
STATIC_URL = '/static/'

MEDIA_ROOT = base_dir_join('mediafiles')
MEDIA_URL = '/media/'

DEFAULT_FILE_STORAGE = 'django.core.files.storage.FileSystemStorage'
STATICFILES_STORAGE = 'django.contrib.staticfiles.storage.StaticFilesStorage'

# Speed up password hashing
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.MD5PasswordHasher',
]

# Celery
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

# Uploaded files go to a temporary directory that is removed after the run.
PRIVATE_STORAGE_ROOT = tempfile.mkdtemp(prefix='cads-test-private-media-')
atexit.register(shutil.rmtree, PRIVATE_STORAGE_ROOT, ignore_errors=True)
PRIVATE_STORAGE_AUTH_FUNCTION = 'datamanagement.models.allow_custom_users'

# Render templates without a frontend build: dev mode needs no manifest. It
# does not check that a real build matches the templates (the browser smoke
# tests do).
DJANGO_VITE["default"]["dev_mode"] = True  # noqa: F405
#-------------------------------------------------------------------------------------------------
