#!/usr/bin/env bash
# One-shot DB initializer for Coolify (no bind mounts): waits for Postgres, and if
# the schema is not present yet, applies all migrations in order then the seed.
# Idempotent — on redeploys (schema already there) it exits 0 without touching data.
# Mirrors db/tools/rebuild.sh order, minus the drop/create (the DB already exists).
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL is required}"

echo "waiting for postgres…"
until psql "$DATABASE_URL" -c 'select 1' >/dev/null 2>&1; do sleep 2; done

if [ -n "$(psql "$DATABASE_URL" -tAc "select to_regclass('public.tenants')")" ]; then
  echo "schema already present — skipping migrations + seed."
  exit 0
fi

for f in /caraj/migrations/*.sql; do
  echo "→ $f"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f" >/dev/null
done
echo "→ seed.sql"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f /caraj/seed.sql >/dev/null
echo "CARAJ schema + seed applied."
