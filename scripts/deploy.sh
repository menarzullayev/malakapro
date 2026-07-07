#!/usr/bin/env bash
# Malaka Pro — deploy (HSM jail) [ADR-0026]. Backup -> pull -> build -> restart.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.nvm/versions/node/v24.13.0/bin:$HOME/.local/bin:$PATH"

echo "1) backup"; bash scripts/backup.sh || true
echo "2) pull";   git pull --ff-only
echo "3) install"; pnpm install --frozen-lockfile
echo "4) migrate"; pnpm --filter @malakapro/api exec prisma migrate deploy
echo "5) build";  pnpm -r build
echo "6) restart"
supervisorctl -c "$HOME/.config/supervisor/supervisord.conf" restart malakapro-api malakapro-bot malakapro-tunnel \
  2>/dev/null || echo "⚠️ supervisorctl mavjud emas — jarayonlarni qo'lda restart qiling"
echo "✅ deploy done"
