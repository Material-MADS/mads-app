#!/usr/bin/env bash
# Start the app image with an empty database, run the browser smoke tests, and
# remove everything again.
#
# Usage: E2E_IMAGE=cads_app:latest e2e/run.sh [playwright options]
#   E2E_KEEP=1   leave the app running afterwards (http://localhost:8020)
set -euo pipefail
cd "$(dirname "$0")"

export E2E_IMAGE="${E2E_IMAGE:-cads_app:latest}"
export E2E_PORT="${E2E_PORT:-8020}"
export E2E_BASE_URL="http://localhost:$E2E_PORT"
export E2E_USER=e2e@example.com
E2E_PASSWORD="$(openssl rand -hex 16)"
export E2E_PASSWORD

finish() {
  status=$?
  if [ "$status" -ne 0 ]; then docker compose logs --tail 50 app || true; fi
  if [ -z "${E2E_KEEP:-}" ]; then docker compose down --volumes; fi
  exit "$status"
}
trap finish EXIT

echo "Starting $E2E_IMAGE"
docker compose up --detach --wait
docker compose exec -T -u app -e E2E_USER -e E2E_PASSWORD app python manage.py shell < seed.py

pnpm install --frozen-lockfile
pnpm exec playwright test "$@"
