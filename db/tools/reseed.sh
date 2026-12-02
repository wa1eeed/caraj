#!/usr/bin/env bash
# Fast reset WITHOUT dropping the database (safe while apps hold connections):
# truncate every data table + the code bookkeeping, then re-apply the canonical seed.
# This reproduces rebuild.sh's post-migration data state without re-running migrations,
# so the e2e suite can start from a known-clean seed on every run.
# Usage: PGHOST=localhost PGUSER=postgres db/tools/reseed.sh [dbname=caraj]
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${1:-caraj}
psql -d "$DB" -v ON_ERROR_STOP=1 -q <<'SQL'
do $$
declare r record;
begin
  -- disable triggers for a clean wipe, then truncate all public data tables + code bookkeeping
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('truncate table public.%I restart identity cascade', r.tablename);
  end loop;
  truncate table app.code_sequences, app.issued_codes restart identity cascade;
end $$;
SQL
psql -d "$DB" -v ON_ERROR_STOP=1 -q -f seed.sql >/dev/null
echo "reseeded $DB"
