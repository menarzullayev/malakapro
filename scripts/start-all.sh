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
  echo "⚠️ supervisord ishlamayapti. Avval: supervisord -c $CONF"
  echo "   so'ng qayta: bash scripts/start-all.sh"
fi
