#!/bin/bash
set -e

python manage.py migrate

# The Docker image collects and compresses the static files when it is
# built, into STATIC_BUILD_DIR, because doing it here takes minutes.
# They are copied rather than used in place, because on the server
# staticfiles is a host directory that nginx serves too.
if [ -n "$STATIC_BUILD_DIR" ] && [ -d "$STATIC_BUILD_DIR" ]; then
  mkdir -p staticfiles
  cp -R "$STATIC_BUILD_DIR"/. staticfiles/
else
  python manage.py collectstatic --noinput
fi

# gunicorn madsapp.wsgi -t 180 -b 0.0.0.0:8000 --limit-request-line 8188 --log-file -
gunicorn madsapp.wsgi -t 360 -b 0.0.0.0:8000 --limit-request-line 8188 --log-file - --workers 4 --threads 2

# python manage.py runserver 0.0.0.0:8000
