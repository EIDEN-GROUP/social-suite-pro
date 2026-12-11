#!/usr/bin/env bash
# Run as root after changing the Hostinger DNS A record for twino.digital
# to 76.13.58.6. Issues the certificate and enables the 443 site.
set -euo pipefail

DOMAIN="${DOMAIN:-twino.digital}"
EXPECTED_IP="${EXPECTED_IP:-76.13.58.6}"
EMAIL="${NOTIFY_EMAIL:-contact@eiden-group.com}"
DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root" >&2
  exit 1
fi

RESOLVED="$(getent ahostsv4 "$DOMAIN" | awk '{print $1}' | sort -u | head -1)"
if [ "$RESOLVED" != "$EXPECTED_IP" ]; then
  echo "$DOMAIN resolves to ${RESOLVED:-nothing}, expected $EXPECTED_IP." >&2
  echo "Update the DNS A record first; refusing to issue a certificate." >&2
  exit 1
fi

"$DIR/scripts/install-nginx.sh"

if [ ! -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
  echo "Requesting Let's Encrypt certificate for $DOMAIN ..."
  certbot certonly --webroot -w /var/www/certbot -d "$DOMAIN" -d "www.$DOMAIN" \
    --non-interactive --agree-tos -m "$EMAIL"
fi

"$DIR/scripts/install-nginx.sh"
echo "Verifying HTTPS ..."
curl -fsS --max-time 10 "https://$DOMAIN/api/health"
echo
echo "Cutover complete."