#!/usr/bin/env bash
# Lightweight local health check for cron/systemd. It checks the app, not the
# external Supabase dependency, so a Supabase incident does not page on the VPS.
set -euo pipefail

URL="${1:-http://127.0.0.1:3100/api/health}"
BODY="$(curl -fsS --max-time 5 "$URL" || true)"

if echo "$BODY" | grep -q '"ok":true'; then
  echo "ok $(date -u +%FT%TZ)"
  exit 0
fi

echo "FAIL $(date -u +%FT%TZ) body=${BODY:-<empty>}" >&2
exit 1