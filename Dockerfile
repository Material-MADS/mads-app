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
# Frontend: build the webpack bundles with the locked JavaScript packages.
# node-sass 6 needs Node 16 or older, so this stays on Node 14 until the
# JavaScript dependencies are updated.
FROM node:14-bullseye AS frontend

WORKDIR /usr/src/app

COPY ./package.json ./yarn.lock /usr/src/app/
RUN yarn install --ignore-engines --frozen-lockfile

COPY ./babel.config.js ./postcss.config.js ./webpack.base.config.js ./webpack.prod.config.js /usr/src/app/
COPY ./assets /usr/src/app/assets
RUN yarn run build

#-------------------------------------------------------------------------------------------------
# Application
FROM python:3.11-bookworm

ENV PYTHONUNBUFFERED 1

WORKDIR /usr/src/app

# psql is used by bin/wait-for-postgres.sh.
RUN apt-get update && apt-get install -y \
  postgresql-client \
  && apt-get clean \
  && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.13.14 /uv /usr/local/bin/uv

# Install the locked dependencies into the system Python, which
# bin/start-app.sh uses. --inexact keeps the packages of the base image.
ENV UV_PROJECT_ENVIRONMENT=/usr/local \
  UV_COMPILE_BYTECODE=1 \
  UV_LINK_MODE=copy
COPY ./pyproject.toml ./uv.lock /usr/src/app/
RUN uv sync --locked --no-dev --no-install-project --inexact \
  && rm -rf /root/.cache/uv

# Kept from the pipenv setup: setuptools is downgraded after the install.
# The reason is not recorded (possibly the node-sass build, which now
# runs in the frontend stage).
RUN uv pip install --system "setuptools==57.4.0"

COPY . /usr/src/app/
COPY --from=frontend /usr/src/app/assets/bundles /usr/src/app/assets/bundles

# CMD sh bin/start-app.sh
EXPOSE 8000

# CMD gunicorn madsapp.wsgi --limit-request-line 8188 --log-file -
#-------------------------------------------------------------------------------------------------
