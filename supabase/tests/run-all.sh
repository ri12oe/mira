#!/usr/bin/env bash
# Runs every SQL check in supabase/tests against a database, and fails if any
# check's assert fails. Used by CI (.github/workflows/ci.yml) on a fresh local
# database built from supabase/migrations.
#
# Locally (needs Docker):
#   npx supabase start
#   bash supabase/tests/run-all.sh
#
# Each check runs in a transaction that is rolled back, so nothing is kept.
# On a LOCAL database it then loads the demo seed and runs its check too;
# it refuses to seed anything else, so it can't reset your real project.
set -uo pipefail

DB_URL="${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
cd "$(dirname "$0")/.." # the supabase/ folder

passed=0
failed=0
output="$(mktemp)"

run() {
  if psql "$DB_URL" --quiet --no-psqlrc -v ON_ERROR_STOP=1 -f "$1" >"$output" 2>&1; then
    echo "PASS  $1"
    passed=$((passed + 1))
  else
    echo "FAIL  $1"
    sed 's/^/      /' "$output"
    failed=$((failed + 1))
  fi
}

for check in tests/*-check.sql; do
  [ "$check" = "tests/seed-demo-check.sql" ] && continue
  run "$check"
done

case "$DB_URL" in
  *@127.0.0.1:* | *@localhost:*)
    run seed-demo.sql
    run tests/seed-demo-check.sql
    ;;
  *)
    echo "SKIP  seed-demo.sql and its check (not a local database)"
    ;;
esac

rm -f "$output"
echo
echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
