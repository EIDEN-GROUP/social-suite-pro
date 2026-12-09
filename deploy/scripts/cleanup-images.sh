#!/usr/bin/env bash
# Weekly disk housekeeping for the Twino deploy. Removes old Twino images
# (keeping the running one and the rollback target), dangling layers and stale
# build cache. It never touches BMS, eiden-office or volume data.
set -euo pipefail

cd "${TWINO_DIR:-/home/deploy/twino}"

CURRENT="$(docker inspect -f '{{.Config.Image}}' twino-app 2>/dev/null || true)"
PREVIOUS="$(cat .previous-image 2>/dev/null || true)"

if [ -n "$CURRENT" ]; then
  docker images --format '{{.Repository}}:{{.Tag}}' \
    | grep '^ghcr.io/eiden-group/social-suite-pro:' | while read -r ref; do
    if [ "$ref" = "$CURRENT" ] || { [ -n "$PREVIOUS" ] && [ "$ref" = "$PREVIOUS" ]; }; then
      continue
    fi
    echo "Removing old Twino image $ref"
    docker image rm "$ref" >/dev/null 2>&1 || true
  done
fi

docker image prune -f >/dev/null 2>&1 || true
docker builder prune -f --filter until=336h >/dev/null 2>&1 || true

echo "Disk after cleanup:"
df -h / | tail -1
docker system df