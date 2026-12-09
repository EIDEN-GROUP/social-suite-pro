#!/usr/bin/env bash
# Logical backup of the Twino Supabase database, streamed through the postgres
# image so nothing extra is installed on the VPS. Requires SUPABASE_DB_URL in
# /home/deploy/twino/.env.production (session pooler URI with the DB password).
#
# Retention: 14 daily files. Copy them off-site (Cloudflare R2/S3 or another
# host) for real disaster recovery; a backup on the same VPS is not enough.
set -euo pipefail

cd "$(dirname "$0")/.."
ENV_FILE="${ENV_FILE:-.env.production}"
BACKUP_DIR="${BACKUP_DIR:-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

# shellcheck disable=SC1090
set -a; . "$ENV_FILE"; set +a

if [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "SUPABASE_DB_URL is not set; skipping database backup." >&2
  exit 0
fi

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
OUT="$BACKUP_DIR/twino-db-$STAMP.sql.gz"

echo "Dumping database to $OUT ..."
docker run --rm -i postgres:16-alpine \
  pg_dump --no-owner --no-privileges --clean --if-exists "$SUPABASE_DB_URL" \
  | gzip -9 > "$OUT"
chmod 600 "$OUT"

# Fail loudly if the dump looks empty.
if [ "$(gzip -dc "$OUT" | wc -c)" -lt 1000 ]; then
  echo "Backup looks empty; keeping it for inspection but reporting failure." >&2
  exit 1
fi

find "$BACKUP_DIR" -name 'twino-db-*.sql.gz' -type f -mtime "+$RETENTION_DAYS" -delete
echo "Backup complete: $OUT"