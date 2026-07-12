#!/usr/bin/env bash
# Prod restart — PHP-FPM launcher shuni proc_open qiladi (host namespace).
# Portni fuser bilan bo'shatib, 4 jarayonni qayta ishga tushiradi.
export HOME=/home/hsm
export PATH="/home/hsm/.local/bin:/home/hsm/.nvm/versions/node/v24.13.0/bin:/usr/bin:/bin"
export DATABASE_URL="file:./malakapro.db"
APP=/home/hsm/apps/malakapro
cd "$APP" || exit 1
LOG=/home/hsm/logs/malakapro
mkdir -p "$LOG"
NODE=/home/hsm/.nvm/versions/node/v24.13.0/bin/node
CF=/home/hsm/.local/bin/cloudflared

# --- cleanup (port + nom bo'yicha) ---
# DIQQAT: jarayonlar MUTLAQ yo'l bilan ishga tushiriladi (pastda), shu bois
# pkill naqshlari ham mutlaq yo'lga mos. Ilgari nisbiy yo'l ("bot/dist/index.js")
# bilan tushirilib, "malakapro/bot/dist" naqshi bilan qidirilardi — hech qachon
# mos kelmagan: botning porti yo'q, shu bois har restartda YANGI nusxa qo'shilib,
# hammasi bir-birining getUpdates'ini o'g'irlagan (409 Conflict).
fuser -k 8010/tcp 2>/dev/null
fuser -k 8011/tcp 2>/dev/null
pkill -f "$APP/api/dist/main.js"       2>/dev/null
pkill -f "$APP/bot/dist/index.js"      2>/dev/null
pkill -f "$APP/scripts/static-server.cjs" 2>/dev/null
pkill -f 'tunnel run malakapro'        2>/dev/null
# eski (nisbiy yo'lli) avlodlarni ham tozalaymiz
pkill -f 'bot/dist/index.js'           2>/dev/null
pkill -f 'api/dist/main.js'            2>/dev/null
pkill -f 'static-server.cjs'           2>/dev/null

# jarayonlar chindan o'lganini kutamiz (max 10s), keyin SIGKILL
for _ in $(seq 1 10); do
  pgrep -f "$APP/bot/dist/index.js" >/dev/null 2>&1 || pgrep -f 'bot/dist/index.js' >/dev/null 2>&1 || break
  sleep 1
done
pkill -9 -f 'bot/dist/index.js' 2>/dev/null
sleep 2

# --- start (MUTLAQ yo'l — pkill naqshlari bilan bir xil) ---
setsid nohup "$NODE" "$APP/api/dist/main.js"          > "$LOG/api.log"    2>&1 &
setsid nohup "$NODE" "$APP/scripts/static-server.cjs" > "$LOG/static.log" 2>&1 &
setsid nohup "$NODE" "$APP/bot/dist/index.js"         > "$LOG/bot.log"    2>&1 &
# NO_AUTOUPDATE=true: cloudflared avto-yangilanganda o'zini o'chiradi (service manager
# qayta ko'taradi deb kutadi); bizda supervisor yo'q (setsid nohup) — o'chib qolgan edi
# (2026-07-12 00:11Z 2026.7.1'ga yangilanib tunnel tushdi). Env-var argv'ни o'zgartirmaydi,
# shu bois yuqoridagi `pkill -f 'tunnel run malakapro'` naqshi mos qolaveradi.
setsid nohup env NO_AUTOUPDATE=true "$CF" tunnel run malakapro > "$LOG/tunnel.log" 2>&1 &
sleep 2
echo "restarted $(date +%T)"
