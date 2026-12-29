ARG := $(word 2, $(MAKECMDGOALS) )

.PHONY: check lint fix clean test testreset

# The same checks as CI, except the browser tests and PostgreSQL.
check: lint
	pnpm test
	DJANGO_SETTINGS_MODULE=madsapp.settings.test uv run python manage.py has_missing_migrations
	uv run python manage.py test --parallel

# Only the lock files, the linters and the format: a few seconds.
lint:
	pnpm install --frozen-lockfile --lockfile-only
	uv lock --check
	pnpm lint
	pnpm format:check
	uv run ruff check .
	uv run ruff format --check .

# Format the code and fix what the linters can fix.
fix:
	pnpm lint --fix
	pnpm format
	uv run ruff check --fix .
	uv run ruff format .

clean:
	@find . -name "*.pyc" -exec rm -rf {} \;
	@find . -name "__pycache__" -delete

test:
	uv run python manage.py test $(ARG) --parallel --keepdb

testreset:
	uv run python manage.py test $(ARG) --parallel
