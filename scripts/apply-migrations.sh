#!/usr/bin/env bash
# Applies migrations to the linked Supabase database with psql from the postgres:17 image.
#
#   scripts/apply-migrations.sh check                 # read-only: show which schema pieces exist
#   scripts/apply-migrations.sh apply <file.sql> ...  # run each file in its own transaction
#
# Needs SUPABASE_DB_PASSWORD in .env.local (Supabase → Project Settings → Database).
# The password is passed to the container through the environment, never on the command line.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
set -a; . "$root/.env.local"; set +a
: "${SUPABASE_DB_PASSWORD:?Add SUPABASE_DB_PASSWORD to .env.local}"

pooler="$(cat "$root/supabase/.temp/pooler-url")"
# Keep the pooler's user and host; drop any password stored in the file.
user="$(printf '%s' "$pooler" | sed -E 's#^postgresql://([^:@]+).*#\1#')"
hostpart="$(printf '%s' "$pooler" | sed -E 's#^postgresql://[^@]*@##')"
export PGPASSWORD="$SUPABASE_DB_PASSWORD"
url="postgresql://$user@$hostpart?sslmode=require"

psql_run() {
  docker run --rm -i -e PGPASSWORD postgres:17 psql "$url" -v ON_ERROR_STOP=1 "$@"
}

case "${1:-}" in
  check)
    psql_run -At <<'SQL'
select 'connected as ' || current_user;
select 'transactions.title: ' || exists(select 1 from information_schema.columns where table_schema='public' and table_name='transactions' and column_name='title');
select 'transaction_parties table: ' || exists(select 1 from information_schema.tables where table_schema='public' and table_name='transaction_parties');
select 'transaction_parties.archived_at: ' || exists(select 1 from information_schema.columns where table_schema='public' and table_name='transaction_parties' and column_name='archived_at');
select 'rows: transactions=' || (select count(*) from public.transactions) || ' organizations=' || (select count(*) from public.organizations) || ' enquiries=' || (select count(*) from public.public_enquiries);
SQL
    ;;
  apply)
    shift
    for file in "$@"; do
      echo "== applying $(basename "$file")"
      psql_run --single-transaction -q < "$file"
      echo "   done"
    done
    ;;
  *) echo "usage: $0 check | apply <file.sql>..." >&2; exit 2 ;;
esac
