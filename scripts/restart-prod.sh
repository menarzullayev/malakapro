#!/usr/bin/env bash
# Prod restart — PHP-FPM launcher shuni proc_open qiladi (host namespace).
# Portni fuser bilan bo'shatib, 4 jarayonni qayta ishga tushiradi.
export HOME=/home/hsm
export PATH="/home/hsm/.local/bin:/home/hsm/.nvm/versions/node/v24.13.0/bin:/usr/bin:/bin"
export DATABASE_URL="file:./malakapro.db"
cd /home/hsm/apps/malakapro || exit 1
LOG=/home/hsm/logs/malakapro
mkdir -p "$LOG"
NODE=/home/hsm/.nvm/versions/node/v24.13.0/bin/node
CF=/home/hsm/.local/bin/cloudflared

# --- cleanup (port + nom bo'yicha) ---
fuser -k 8010/tcp 2>/dev/null
fuser -k 8011/tcp 2>/dev/null
pkill -f 'malakapro/api/dist'   2>/dev/null
pkill -f 'malakapro/bot/dist'   2>/dev/null
pkill -f 'static-server.cjs'    2>/dev/null
pkill -f 'tunnel run malakapro' 2>/dev/null
sleep 3

# --- start ---
setsid nohup "$NODE" api/dist/main.js          > "$LOG/api.log"    2>&1 &
setsid nohup "$NODE" scripts/static-server.cjs > "$LOG/static.log" 2>&1 &
setsid nohup "$NODE" bot/dist/index.js         > "$LOG/bot.log"    2>&1 &
setsid nohup "$CF" tunnel run malakapro        > "$LOG/tunnel.log" 2>&1 &
sleep 2
echo "restarted $(date +%T)"
