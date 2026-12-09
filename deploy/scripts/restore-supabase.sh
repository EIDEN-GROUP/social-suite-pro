#!/usr/bin/env bash
# Restore a Twino Supabase logical backup. DESTRUCTIVE: --clean drops and
# recreates objects in the target database. Test on a staging project first.
#
#   ./restore-supabase.sh backups/twino-db-YYYYmmdd-HHMMSS.sql.gz
set -euo pipefail

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "usage: ./restore-supabase.sh <backup.sql.gz>" >&2
  exit 2
fi

cd "$(dirname "$0")/.."
ENV_FILE="${ENV_FILE:-.env.production}"
# shellcheck disable=SC1090
set -a; . "$ENV_FILE"; set +a

if [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "SUPABASE_DB_URL is not set." >&2
  exit 1
fi

echo "About to restore $FILE into the configured database."
echo "Ensure you have a fresh backup and that no app writes are happening."
printf "Type 'restore twino' to continue: "
read -r answer
if [ "$answer" != "restore twino" ]; then
  echo "Aborted."
  exit 1
fi

gzip -dc "$FILE" | docker run --rm -i postgres:16-alpine \
  psql -v ON_ERROR_STOP=1 "$SUPABASE_DB_URL"
echo "Restore finished."