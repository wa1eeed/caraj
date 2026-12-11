#!/usr/bin/env bash
# DB initializer/synchronizer for Coolify. Keeps the deployed database in sync
# with the repo: on first boot it applies all migrations + seed; on later
# deploys it re-applies ONLY when the schema/seed actually changed (a hash of
# migrations + seed), doing a clean reset so new seed data + schema take effect.
#
# NOTE: a reset wipes the demo data and reloads it from seed.sql. That is the
# intended behaviour for the demo/staging DB (its data IS the seed). For a real
# production DB with user data, pin the schema and disable resets.
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL is required}"

echo "waiting for postgres…"
until psql "$DATABASE_URL" -c 'select 1' >/dev/null 2>&1; do sleep 2; done

# A marker schema that survives resets, holding the last-applied hash.
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c "create schema if not exists meta; create table if not exists meta.deploy (id int primary key, db_hash text, applied_at timestamptz default now());" >/dev/null

HASH=$(cat /caraj/migrations/*.sql /caraj/seed.sql | md5sum | cut -d' ' -f1)
STORED=$(psql "$DATABASE_URL" -tAc "select db_hash from meta.deploy where id = 1" 2>/dev/null | tr -d '[:space:]' || true)

if [ "$STORED" = "$HASH" ]; then
  echo "database already in sync (hash $HASH) — nothing to do."
  exit 0
fi

echo "schema/seed changed (stored='$STORED' current='$HASH') — resetting and reloading…"
# Clean slate: drop the app + public schemas (keeps the meta marker). Migration
# 0001 recreates roles/extensions idempotently (create … if not exists), so the
# cluster-level roles are left in place and re-granted by the migrations.
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q <<'SQL' >/dev/null
drop schema if exists app cascade;
drop schema if exists public cascade;
create schema public;
SQL

for f in /caraj/migrations/*.sql; do
  echo "→ $f"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f" >/dev/null
done
echo "→ seed.sql"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f /caraj/seed.sql >/dev/null

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c "insert into meta.deploy (id, db_hash, applied_at) values (1, '$HASH', now()) on conflict (id) do update set db_hash = excluded.db_hash, applied_at = now();" >/dev/null
echo "CARAJ schema + seed applied (hash $HASH)."
