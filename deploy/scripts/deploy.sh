#!/usr/bin/env bash
# Deploy/promote a Twino image on the VPS with a health check and rollback.
# Run from /home/deploy/twino. The deploy user must be able to use Docker.
set -euo pipefail

IMAGE="${1:-}"
if [ -z "$IMAGE" ]; then
  echo "usage: ./deploy.sh ghcr.io/eiden-group/social-suite-pro:<tag>" >&2
  exit 2
fi

# The script can live either in /home/deploy/twino or in its scripts/ directory.
cd "${TWINO_DIR:-/home/deploy/twino}"

COMPOSE="docker compose -f docker-compose.production.yml"
PREVIOUS_FILE=".previous-image"

# Remember what is running now so a failed rollout can go back.
if docker inspect twino-app >/dev/null 2>&1; then
  docker inspect -f '{{.Config.Image}}' twino-app > "$PREVIOUS_FILE" || true
fi

if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "Using local image $IMAGE"
else
  echo "Pulling $IMAGE ..."
  TWINO_IMAGE="$IMAGE" $COMPOSE pull
fi

echo "Starting $IMAGE ..."
TWINO_IMAGE="$IMAGE" $COMPOSE up -d --remove-orphans

echo "Waiting for health ..."
healthy=0
for _ in $(seq 1 40); do
  state="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' twino-app 2>/dev/null || echo missing)"
  if [ "$state" = "healthy" ]; then
    healthy=1
    break
  fi
  if [ "$state" = "exited" ]; then
    break
  fi
  sleep 2
done

if [ "$healthy" = "1" ]; then
  echo "Deploy OK: $IMAGE"
  # Keep only the running image and the rollback target; everything else for
  # Twino is pruned so repeated deploys cannot fill the 48 GB disk.
  previous="$(cat "$PREVIOUS_FILE" 2>/dev/null || true)"
  docker images --format '{{.Repository}}:{{.Tag}}' \
    | grep '^ghcr.io/eiden-group/social-suite-pro:' | while read -r ref; do
    if [ "$ref" = "$IMAGE" ] || { [ -n "$previous" ] && [ "$ref" = "$previous" ]; }; then
      continue
    fi
    echo "Removing old image $ref"
    docker image rm "$ref" >/dev/null 2>&1 || true
  done
  docker image rm twino:local >/dev/null 2>&1 || true
  docker image prune -f >/dev/null 2>&1 || true
  docker builder prune -f --filter until=168h >/dev/null 2>&1 || true
  exit 0
fi

echo "Health check failed for $IMAGE" >&2
docker logs --tail 80 twino-app >&2 || true

if [ -s "$PREVIOUS_FILE" ]; then
  previous="$(cat "$PREVIOUS_FILE")"
  if [ -n "$previous" ] && [ "$previous" != "$IMAGE" ]; then
    echo "Rolling back to $previous ..." >&2
    TWINO_IMAGE="$previous" $COMPOSE up -d --remove-orphans
    exit 1
  fi
fi
echo "No previous image recorded; leaving the failed container in place for inspection." >&2
exit 1