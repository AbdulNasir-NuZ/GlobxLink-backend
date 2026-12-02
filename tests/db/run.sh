#!/usr/bin/env bash
# Database checks, in two scenarios:
#   1. An existing project: the earlier migrations plus legacy data, then the
#      corrective migration (tests/db/legacy-*.sql).
#   2. A fresh project: every migration on an empty database, the corrective
#      migration applied a second time, then tests/db/assertions.sql.
#
# Each scenario gets a throwaway postgres:17-alpine container (Docker required).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
fixes="$root/supabase/migrations/202612010001_review_fixes.sql"
container=""

cleanup() {
  if [ -n "$container" ]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi
}
trap cleanup EXIT

start_database() {
  cleanup
  container="globxlink-db-test-$$-$1"
  docker run -d --name "$container" -e POSTGRES_PASSWORD=test postgres:17-alpine >/dev/null
  for _ in $(seq 1 30); do
    if docker exec "$container" pg_isready -U postgres -h 127.0.0.1 >/dev/null 2>&1; then break; fi
    sleep 1
  done
  # The server restarts once at the end of first-time initialisation.
  sleep 2
  run_sql "$here/stub.sql"
}

run_sql() {
  docker exec -i "$container" psql -U postgres -h 127.0.0.1 -q -v ON_ERROR_STOP=1 < "$1"
}

echo "== existing project"
start_database existing
for migration in "$root"/supabase/migrations/*.sql; do
  [ "$migration" = "$fixes" ] && continue
  echo "   migration $(basename "$migration")"
  run_sql "$migration"
done
echo "   legacy data"
run_sql "$here/legacy-seed.sql"
echo "   corrective migration"
run_sql "$fixes"
run_sql "$here/legacy-assertions.sql"

echo "== fresh project"
start_database fresh
for migration in "$root"/supabase/migrations/*.sql; do
  echo "   migration $(basename "$migration")"
  run_sql "$migration"
done
echo "   corrective migration again (must be safe to re-run)"
run_sql "$fixes"
echo "   behavioural checks"
run_sql "$here/assertions.sql"
