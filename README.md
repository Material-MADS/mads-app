[//]: # (==============================================================================================================)
[//]: # (This is the Main ReadMe file for the CADS/MADS project)
[//]: # (Description: How to set up the project server from Git, how to manage it as well as credits to the developers)
[//]: # (==============================================================================================================)

[![License: MIT](https://img.shields.io/github/license/vintasoftware/django-react-boilerplate.svg)](LICENSE.txt)

# MADS/CADS Application (madsapp)

MADS/CADS is an integrated web-based visual platform for Materials/Catalysts Informatics.
The platform helps material scientists design new materials with:

- Sharing of material data and analysis tools,
- Support for trial-and-error process of data analysis with user-friendly interactive visual interfaces.

## Running

### Requirements

- node.js 24
  - [pnpm](https://pnpm.io/) (the version in `packageManager` in `package.json`)
- Python 3.11
  - [uv](https://docs.astral.sh/uv/) 0.13 or later
  - Django 5.2 (installed by uv)
- PostgreSQL 14 or later on servers

### Setup

- On project root, do the following:
- Create a copy of the following setting files from templates:
  - `.env.example` -> `.env`
  - `madsapp/settings/local.py.example` -> `madsapp/settings/local.py`

### Install Dependencies

- Open a command line window and go to the project's directory.
- Python packaging and dependency management
  ```
  # Install python packages (including the dev group) into .venv from uv.lock.
  uv sync
  ```
  The versions are pinned in `uv.lock`. To add or update a package, edit `pyproject.toml`
  and run `uv lock`, then commit both files.<br>
  If you have any problems, please confirm the Python and uv versions.
  You can remove the virtualenv and retry with:
  ```
  rm -rf .venv && uv sync
  ```
- Install javascript packages with pnpm. The versions are pinned in `pnpm-lock.yaml`, and the
  pnpm settings are in `pnpm-workspace.yaml`.
  ```
  pnpm install --frozen-lockfile --ignore-scripts
  ```

### Running the project

- Open a command line window and go to the project's directory, and start the Vite dev server
  (port 3000, or `DEV_SERVER_PORT`). The pages load the frontend from it, and changes show up
  without a reload. To use a build instead, run `pnpm run build` and set
  `DJANGO_VITE_DEV_MODE=False`.
  ```
  pnpm run start
  ```
- Open another command line window and go to the project's directory.
  ```
  # Activate python virtualenv (or prefix each command with "uv run").
  source .venv/bin/activate
  ```
- Create the migrations for `users` app with:
  ```
  python manage.py makemigrations
  ```
- Run the migrations:
  ```
  python manage.py migrate
  ```
- Run the server app:
  ```
  python manage.py runserver
  ```

### Running the tests

- Run all Python tests (the test settings use SQLite and need no frontend build):
  ```
  uv run python manage.py test
  ```
  CI also runs them on PostgreSQL. To do that locally, point `TEST_DATABASE_URL` to a server
  where the user may create databases (Django creates and removes `test_<name>`):
  ```
  docker run -d --rm --name cads-test-db -e POSTGRES_PASSWORD=test -p 127.0.0.1:5433:5432 postgres:18
  TEST_DATABASE_URL=postgres://postgres:test@127.0.0.1:5433/postgres uv run python manage.py test
  ```

- Run the JavaScript unit tests with Vitest. They are the `*.test.js` and `*.test.jsx` files next
  to the code, and components are tested with Testing Library:
  ```shell
  pnpm install
  pnpm test              # once; `pnpm test:watch` runs them again after each change
  pnpm coverage
  ```
  `pnpm lint` checks the code with oxlint (`.oxlintrc.json`). CI runs both.

- Look at the charts and other visualization components on their own, without Django, in
  Storybook. Their examples are the `*.stories.jsx` files next to the code:
  ```shell
  pnpm storybook         # then open http://localhost:9001
  ```
  The tests open every story in Chrome and fail when one of them has an error. CI runs them too:
  ```shell
  pnpm -C e2e install
  pnpm build-storybook && pnpm test:storybook
  ```

- Run the browser smoke tests. They start an app image with an empty database, click through
  the main features in Chrome (log in, draw a chart, calculate on the server, save a workspace)
  and remove the containers again:
  ```
  docker build --platform linux/amd64 -t cads_app:latest .
  e2e/run.sh
  ```
  They need Docker Compose v2, Node.js 24, pnpm and Google Chrome. Set `E2E_IMAGE` to test another
  image and `E2E_KEEP=1` to leave the app running. The Python tests render the pages
  without the frontend build, so only these tests notice a broken build.

### Missing Data Info

If you have an old database for your previous version of CADS and notice that some or all of that data does not contain file size info or number of rows and columns, then 
- close the server, 
- run the script below 
  ```  
    python manage.py backfill_file_size
  ```
- and restart 

and all the old data should have the correct info. New data added after the feature update will get the correct meta data added automatically.


### docker-compose

A docker-compose setting example is included. You can make a copy of `docker-compose.yml.example` and `nginx/nginx.conf.example`, then edit them to fit your requirements.

`bin/appctl` runs the usual operations with Docker Compose v2 (`docker compose`) from the repository root, wherever it is called from:

```
bin/appctl start | stop | restart | status | logs [service]
bin/appctl backup            # DB dump and private_media archive in ./backups/<timestamp>/
bin/appctl update            # backup, keep the current image, git pull, build, start
bin/appctl rollback          # start the image kept by the last update
```

It never removes volumes or images. `rollback` does not undo database migrations: restore the dump that `update` took if needed. Set `BACKUP_DIR` to write backups elsewhere.

#### Upgrading to 2.1.0

- Users must reach the site over HTTPS, or at `http://localhost`: browsers no longer send the
  login cookie over plain HTTP to other addresses.

#### Upgrading to 2.0.0 (Django 5.2)

- Move the database to PostgreSQL 14 or later first (next section); 1.x runs on both.
- The proxy must send `X-Forwarded-Proto` (as `nginx/nginx.conf.example` does). Django now checks
  the `Origin` of form posts, and without the header every login and form post fails with 403.
- If users reach the site under a name or port other than the `Host` that the proxy sends, list
  those origins in `CSRF_TRUSTED_ORIGINS` (see `.env.example`).
- The `/rest-auth/` API endpoints are removed. API tokens made in the admin still work.
- The app container runs the new migrations when it starts (`bin/start-app.sh`); `bin/appctl update`
  takes a backup before that.

#### Moving the database to PostgreSQL 18

The example now runs PostgreSQL 18; the app needs 14 or later from 2.0.0 (Django 5.2). PostgreSQL does not read the data of an older major version, and from 18 the image keeps
its data in `/var/lib/postgresql/18/docker`, so move the data with a dump into a new volume. The
old volume stays untouched for a rollback.

1. With the old database running, take a backup: `bin/appctl backup`.
2. `bin/appctl stop`.
3. In your `docker-compose.yml`, set the `db` image to `postgres:18` and mount a new volume at
   `/var/lib/postgresql` (for example `dbdata18:/var/lib/postgresql`, and add `dbdata18:` under
   `volumes:`).
4. Start the new, empty database and restore the dump into it:
   ```
   docker compose up -d db
   until docker compose exec -T db pg_isready -q -h 127.0.0.1; do sleep 1; done
   docker compose exec -T db sh -c 'pg_restore --clean --if-exists --no-acl --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/<timestamp>/db.pg_dump
   ```
   The first start initialises the database and restarts it; the loop waits for the real
   server, which unlike the first one listens on TCP. `--clean --if-exists` lets the restore
   replace the empty `public` schema that the new database already has.
5. `bin/appctl start`, then log in and open some workspaces and data sources.

To go back, stop the app, restore the old image and volume lines, and start it again.

#### The app's user and the data folders

The app runs as the user `app` (uid 10001), not root. The container starts as root only to make
`app` the owner of the folders it writes to, `staticfiles`, `mediafiles` and `private_media`, and
then switches to `app`. Files that root leaves there, for example after a rollback to an older
image or a restore from a backup, are taken over at the next start, so restart the app after
either.

`docker compose exec app ...` runs as root. Add `-u app` to commands that create files, such as
`docker compose exec -u app app python manage.py ...`.

## Documentations

Visit https://cads.eng.hokudai.ac.jp/docs-static/ .

Design notes for developers are in [design/](design/): [access control](design/access-control.md) and [calculations](design/calculations.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, pull requests, tests and releases.

## Publications

Jun Fujima, Yuzuru Tanaka, Itsuki Miyazato, Lauren Takahashi, Keisuke Takahashi
‘Catalyst Acquisition by Data Science (CADS): a web-based catalyst informatics platform for discovering catalysts’
React. Chem. Eng. (2020) 5 (5), 903-911.
https://doi.org/10.1039/D0RE00098A

## License

[MIT License](LICENSE.txt)

Copyright (c) 2018-present MADS/CADS development team
