#!/bin/bash
# malakapro guardian — "qulashda tezroq" qatlami.
# Host-namespace'da (PHP-FPM launcher orqali) doimiy ishlaydi: har ~45s health tekshiradi,
# biror komponent o'lsa darhol restart-prod.sh bilan ko'taradi. Reboot'da bu ham o'ladi —
# uni kunlik FaceID cron `_mp_boot.php?action=ensure` qayta boshlaydi.
# Self-dedupe: boshqa guardian heartbeat'i yangi bo'lsa (<120s) darhol chiqadi.
APP=/home/hsm/apps/malakapro
LOG=/home/hsm/logs/malakapro
export HOME=/home/hsm
export PATH=/home/hsm/.local/bin:/home/hsm/.nvm/versions/node/v24.13.0/bin:/usr/bin:/bin
export DATABASE_URL="file:./malakapro.db"
mkdir -p "$LOG"
HB="$LOG/guardian-hb"

# single-instance guard
if [ -f "$HB" ]; then
  age=$(( $(date +%s) - $(stat -c %Y "$HB" 2>/dev/null || echo 0) ))
  [ "$age" -lt 120 ] && exit 0
fi

echo "$(date -Is) guardian START" >> "$LOG/guardian.log"
while true; do
  date +%s > "$HB"
  api=$(curl -s -o /dev/null -w '%{http_code}' -m 6 http://127.0.0.1:8010/health 2>/dev/null)
  web=$(curl -s -o /dev/null -w '%{http_code}' -m 6 http://127.0.0.1:8011/ 2>/dev/null)
  if [ "$api" != "200" ] || [ "$web" != "200" ]; then
    echo "$(date -Is) DOWN api=$api web=$web -> restart-prod.sh" >> "$LOG/guardian.log"
    bash "$APP/scripts/restart-prod.sh" >> "$LOG/guardian.log" 2>&1
    sleep 15
  fi
  # log rotatsiya (1 MB)
  for f in "$LOG/guardian.log"; do
    [ -f "$f" ] && [ "$(stat -c %s "$f" 2>/dev/null || echo 0)" -gt 1048576 ] && tail -c 200000 "$f" > "$f.tmp" && mv "$f.tmp" "$f"
  done
  sleep 45
done
