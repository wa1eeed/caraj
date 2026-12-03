#!/usr/bin/env bash
# First-boot DB init for the postgres container: apply CARAJ migrations in order,
# then seed. Runs once (Postgres runs /docker-entrypoint-initdb.d/* on an empty
# data dir), as the superuser, against $POSTGRES_DB (= caraj). Mirrors the order
# in db/tools/rebuild.sh without the drop/create (the image already made the DB).
set -euo pipefail
DB="${POSTGRES_DB:-caraj}"
for f in /caraj/migrations/*.sql; do
  echo "→ $f"
  psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$DB" -f "$f" >/dev/null
done
echo "→ seed.sql"
psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$DB" -f /caraj/seed.sql >/dev/null
echo "CARAJ schema + seed applied."
