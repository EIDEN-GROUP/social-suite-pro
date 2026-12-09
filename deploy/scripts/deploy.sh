#!/usr/bin/env bash
# Deploy/promote a Twino image on the VPS with a health check and rollback.
# Run from /home/deploy/twino. The deploy user must be able to use Docker.
set -euo pipefail

IMAGE="${1:-}"
if [ -z "$IMAGE" ]; then
  echo "usage: ./deploy.sh ghcr.io/eiden-group/social-suite-pro:<tag>" >&2
  exit 2
fi

cd "$(dirname "$0")/.."

COMPOSE="docker compose -f docker-compose.production.yml"
PREVIOUS_FILE=".previous-image"

# Remember what is running now so a failed rollout can go back.
if docker inspect twino-app >/dev/null 2>&1; then
  docker inspect -f '{{.Config.Image}}' twino-app > "$PREVIOUS_FILE" || true
fi

echo "Pulling $IMAGE ..."
TWINO_IMAGE="$IMAGE" $COMPOSE pull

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
  docker image prune -f >/dev/null 2>&1 || true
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