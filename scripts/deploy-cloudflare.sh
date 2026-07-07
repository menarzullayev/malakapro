#!/usr/bin/env bash
# MalakaPro named-tunnel deploy — `cloudflared tunnel login` QILINGANDAN keyin ishga tushiring.
# bugvector.uz Cloudflare hisobingizда bo'lishi shart.
set -euo pipefail
export PATH="$HOME/.local/bin:$HOME/.nvm/versions/node/v24.13.0/bin:$PATH"

NAME="malakapro"
HOST="malakapro.bugvector.uz"

if [ ! -f "$HOME/.cloudflared/cert.pem" ]; then
  echo "❌ Avval: cloudflared tunnel login (brauzerда bugvector.uz avtorizatsiya)"
  exit 1
fi

# 1) Tunnel yaratish (agar yo'q bo'lsa)
if ! cloudflared tunnel list 2>/dev/null | grep -qw "$NAME"; then
  cloudflared tunnel create "$NAME"
fi
UUID="$(cloudflared tunnel list 2>/dev/null | awk -v n="$NAME" '$2==n{print $1}')"
echo "✅ tunnel: $NAME ($UUID)"

# 2) DNS route (malakapro.bugvector.uz -> tunnel)
cloudflared tunnel route dns "$NAME" "$HOST" || echo "(DNS route allaqachon bor)"

# 3) config.yml
cat > "$HOME/.cloudflared/config.yml" <<EOF
tunnel: $UUID
credentials-file: $HOME/.cloudflared/$UUID.json
ingress:
  - hostname: $HOST
    path: /api/.*
    service: http://127.0.0.1:8010
  - hostname: $HOST
    service: http://127.0.0.1:8011
  - service: http_status:404
EOF
echo "✅ ~/.cloudflared/config.yml yozildi"
echo "Endi: bash scripts/start-all.sh (supervisord bilan ishga tushirish)"
