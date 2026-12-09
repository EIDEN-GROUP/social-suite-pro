#!/usr/bin/env bash
# Calls the in-app publishing runner the same way the former Vercel cron did.
set -euo pipefail

cd "$(dirname "$0")/.."
# shellcheck disable=SC1090
set -a; . .env.production; set +a

if [ -z "${CRON_SECRET:-}" ]; then
  echo "CRON_SECRET is not set" >&2
  exit 1
fi

curl -fsS --max-time 120 \
  -H "Authorization: Bearer $CRON_SECRET" \
  "http://127.0.0.1:3100/api/cron/publish"