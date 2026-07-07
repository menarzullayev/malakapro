#!/usr/bin/env bash
# Malaka Pro — barcha jarayonlarni supervisord bilan ishga tushirish.
# Oldindan: cloudflared tunnel login + bash scripts/deploy-cloudflare.sh bajarilgan.
set -e
export PATH="$HOME/.local/bin:$HOME/.nvm/versions/node/v24.13.0/bin:$PATH"
cd "$(dirname "$0")/.."
mkdir -p "$HOME/logs/malakapro"
ln -sf "$PWD/infra/supervisord/malakapro.conf" "$HOME/.config/supervisor/conf.d/malakapro.conf"

SOCK="$HOME/.local/run/supervisor.sock"
CONF="$HOME/.config/supervisor/supervisord.conf"
if [ -S "$SOCK" ]; then
  supervisorctl -c "$CONF" reread
  supervisorctl -c "$CONF" update
  supervisorctl -c "$CONF" restart "malakapro:*" 2>/dev/null || supervisorctl -c "$CONF" start "malakapro:*"
  supervisorctl -c "$CONF" status "malakapro:*"
else
  echo "supervisord o'chiq — ishga tushirilmoqda..."
  "$HOME/.local/bin/supervisord" -c "$CONF" || true
  sleep 3
  if [ -S "$SOCK" ]; then
    supervisorctl -c "$CONF" reread || true
    supervisorctl -c "$CONF" update || true
    supervisorctl -c "$CONF" start "malakapro:*" 2>/dev/null || true
    supervisorctl -c "$CONF" status "malakapro:*"
  else
    echo "⚠️ supervisord ko'tarilmadi — PHP-FPM watchdog kerak (yuzdanyuz namunasi)."
  fi
fi
