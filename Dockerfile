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
FROM python:3.9

ENV PYTHONUNBUFFERED 1

RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app

RUN apt-get update && apt-get install -y apt-transport-https

RUN sh -c 'curl -sS https://dl.yarnpkg.com/debian/pubkey.gpg | apt-key add -' \
  && sh -c 'echo "deb https://dl.yarnpkg.com/debian/ stable main" | tee /etc/apt/sources.list.d/yarn.list' \
  && sh -c 'apt-key adv --keyserver keyserver.ubuntu.com --recv-keys 1655A0AB68576280' \
  && sh -c 'echo "deb https://deb.nodesource.com/node_14.x bullseye main" | tee /etc/apt/sources.list.d/nodesource.list'
# sudo apt-get install -y nodejs

RUN apt-get update && apt-get install -y \
  postgresql-client \
  yarn \
  # s3cmd=1.1.* \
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
# The reason is not recorded (possibly the node-sass build by yarn below).
RUN uv pip install --system "setuptools==57.4.0"

COPY ./package.json /usr/src/app/
COPY ./yarn.lock /usr/src/app/
RUN yarn install --ignore-engines --frozen-lockfile

COPY . /usr/src/app/

RUN yarn run build

# CMD sh bin/start-app.sh
EXPOSE 8000

# CMD gunicorn madsapp.wsgi --limit-request-line 8188 --log-file -
#-------------------------------------------------------------------------------------------------
