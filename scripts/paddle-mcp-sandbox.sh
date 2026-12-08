#!/bin/sh
# Local MCP wrapper: read the sandbox key from the gitignored .env and proxy
# the remote Paddle sandbox MCP. Keeps the key out of config files and chat.
set -eu
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
KEY=$(sed -n 's/^PADDLE_API_KEY=//p' "$DIR/../.env" | head -n 1)
if [ -z "$KEY" ]; then
  echo "PADDLE_API_KEY missing in .env" >&2
  exit 1
fi
exec "$DIR/../node_modules/.bin/mcp-remote" \
  https://sandbox-mcp.paddle.com/mcp \
  --header "Authorization: Bearer $KEY"
