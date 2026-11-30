#!/bin/bash
# Local dev launcher: chat (:3003/:3004), relay (:3030), Next (:3000), Caddy gateway (:81).
# Open http://localhost:81 (the gateway routes socket.io via ?XTransformPort=).
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
mkdir -p .run
bash scripts/start-services.sh
pgrep -f "caddy run" >/dev/null || nohup caddy run --config Caddyfile --adapter caddyfile > .run/caddy.log 2>&1 &
pgrep -f "next dev" >/dev/null || nohup npx next dev -p 3000 > .run/next.log 2>&1 &
echo "Game: http://localhost:81   (logs in .run/, *.log)"
