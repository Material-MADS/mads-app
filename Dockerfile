#=================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2023
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
# ________________________________________________________________________________________________
# Description: Dockerfile for running CADS via Docker
#=================================================================================================

#-------------------------------------------------------------------------------------------------
# Frontend: build the Vite bundles with the locked JavaScript packages.
# The bundles do not depend on the CPU, so this stage runs on the build
# machine's own platform instead of emulating the target one.
# Install scripts are skipped: only canvas needs its script, and only Jest
# uses canvas.
FROM --platform=$BUILDPLATFORM node:24-bookworm AS frontend

WORKDIR /usr/src/app

# The version must match "packageManager" in package.json.
RUN npm install --global pnpm@12.30.1
COPY ./package.json ./pnpm-lock.yaml ./pnpm-workspace.yaml /usr/src/app/
COPY ./patches /usr/src/app/patches
RUN pnpm install --frozen-lockfile --ignore-scripts

COPY ./vite.config.mjs /usr/src/app/
COPY ./assets /usr/src/app/assets
RUN pnpm run build

#-------------------------------------------------------------------------------------------------
# Application
# The slim image has no compilers; every locked package installs from a
# wheel or is pure Python.
FROM python:3.11-slim-bookworm

ENV PYTHONUNBUFFERED 1

WORKDIR /usr/src/app

# psql is used by bin/wait-for-postgres.sh, libmagic by python-magic, and
# the X and expat libraries by the drawing module of RDKit.
RUN apt-get update && apt-get install -y --no-install-recommends \
  postgresql-client \
  libmagic1 \
  libexpat1 libx11-6 libxext6 libxrender1 \
  && rm -rf /var/lib/apt/lists/*

# Install the locked dependencies into the system Python, which
# bin/start-app.sh uses. --inexact keeps the packages of the base image.
# uv is mounted only for this step and leaves no binary or cache behind.
# git fetches DOPtools and is removed again in the same step.
ENV UV_PROJECT_ENVIRONMENT=/usr/local \
  UV_COMPILE_BYTECODE=1 \
  UV_LINK_MODE=copy
COPY ./pyproject.toml ./uv.lock /usr/src/app/
RUN --mount=from=ghcr.io/astral-sh/uv:0.13.14,source=/uv,target=/bin/uv \
  apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
  && uv sync --locked --no-dev --no-install-project --inexact --no-cache \
  && apt-get purge -y --auto-remove git \
  && rm -rf /var/lib/apt/lists/*

COPY . /usr/src/app/
COPY --from=frontend /usr/src/app/assets/bundles /usr/src/app/assets/bundles

# Collect and compress the static files once here instead of at every start;
# bin/start-app.sh copies them from STATIC_BUILD_DIR. The production settings
# need these values to load. They are placeholders and are not kept in the
# image; the real ones are given when the container runs.
RUN DJANGO_SETTINGS_MODULE=madsapp.settings.production \
  SECRET_KEY=collectstatic DATABASE_URL=sqlite:// ALLOWED_HOSTS=localhost \
  EMAIL_HOST=localhost EMAIL_HOST_USER= EMAIL_HOST_PASSWORD= \
  REDIS_URL=redis://localhost APP_DISABLE_SIGNUP=False MAX_FILE_SIZE=0 \
  python manage.py collectstatic --noinput \
  && mv staticfiles staticfiles-build
ENV STATIC_BUILD_DIR=/usr/src/app/staticfiles-build

# The app runs as a user that is not root, so that a break-in can change
# less. The entrypoint starts as root to take over the folders the app
# writes to (it writes only there and to /tmp), then switches to this user.
# The home folder is for the caches of libraries.
RUN useradd --uid 10001 --user-group --create-home --shell /usr/sbin/nologin app \
  && mkdir -p staticfiles mediafiles private_media
ENTRYPOINT ["./bin/docker-entrypoint.sh"]

# CMD sh bin/start-app.sh
EXPOSE 8000

# CMD gunicorn madsapp.wsgi --limit-request-line 8188 --log-file -
#-------------------------------------------------------------------------------------------------
