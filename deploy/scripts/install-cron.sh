#!/usr/bin/env bash
# Installs the deploy user's crontab entries for backups, health checks and the
# publishing runner. Run as the deploy user; no sudo required.
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"

TMP="$(mktemp)"
crontab -l 2>/dev/null | grep -v 'twino' > "$TMP" || true

cat >> "$TMP" <<EOF
# twino
15 2 * * * cd $DIR && ./scripts/backup-supabase.sh >> backups/backup.log 2>&1
*/5 * * * * cd $DIR && ./scripts/healthcheck.sh >> healthcheck.log 2>&1
0 3 * * * cd $DIR && ./scripts/cron-publish.sh >> cron-publish.log 2>&1
30 4 * * 0 cd $DIR && ./scripts/cleanup-images.sh >> cleanup.log 2>&1
EOF

crontab "$TMP"
rm -f "$TMP"
echo "Installed twino cron entries for $(whoami)."