#!/usr/bin/env bash
# Rebuild a database from scratch: migrations → seed → invariant tests → catalogue.
# Connection uses standard libpq env vars (PGHOST, PGPORT, PGUSER, PGPASSWORD).
# Usage: PGHOST=localhost PGUSER=postgres db/tools/rebuild.sh [dbname=madar]
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${1:-madar}
psql -d postgres -v ON_ERROR_STOP=1 -q -c "drop database if exists $DB" -c "create database $DB" 2>&1 | grep -v NOTICE || true
for f in migrations/*.sql; do echo "→ $f"; psql -d "$DB" -v ON_ERROR_STOP=1 -q -f "$f" >/dev/null; done
echo "→ seed.sql";                psql -d "$DB" -v ON_ERROR_STOP=1 -q -f seed.sql >/dev/null
echo "→ tests/db_invariants.sql"; psql -d "$DB" -v ON_ERROR_STOP=1 -q -f tests/db_invariants.sql 2>&1 | grep -E "ok |PASSED|ERROR|FAILED"
PGURI="postgresql:///$DB" python3 tools/catalogue.py
