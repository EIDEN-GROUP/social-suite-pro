#!/usr/bin/env bash
# Install the Twino Nginx site additively. Host Nginx (port 80) is installed
# first; the eiden-nginx container (port 443) is only configured once a TLS
# certificate exists. It never removes or edits existing eiden-group sites.
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
CONF_DIR="/home/deploy/crm-edien/docker/nginx/conf.d"
HOST_SITE="/etc/nginx/sites-available/twino.eiden-group.com"

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root" >&2
  exit 1
fi

echo "Installing host port-80 site ..."
cp "$DIR/nginx/host-twino-port80.conf" "$HOST_SITE"
ln -sfn "$HOST_SITE" /etc/nginx/sites-enabled/twino.eiden-group.com
nginx -t
systemctl reload nginx

if [ ! -f /etc/letsencrypt/live/twino.eiden-group.com/fullchain.pem ]; then
  echo "TLS certificate missing; port 443 site not installed yet."
  echo "After DNS points here, run:"
  echo "  certbot certonly --webroot -w /var/www/certbot -d twino.eiden-group.com \\"
  echo "    --non-interactive --agree-tos -m ${NOTIFY_EMAIL:-contact@eiden-group.com}"
  echo "  $0"
  exit 0
fi

echo "Installing container 443 site ..."
cp "$DIR/nginx/twino.eiden-group.com.conf" "$CONF_DIR/twino.eiden-group.com.conf"
docker exec eiden-nginx nginx -t
docker exec eiden-nginx nginx -s reload
echo "Twino Nginx sites installed and reloaded."