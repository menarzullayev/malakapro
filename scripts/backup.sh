#!/usr/bin/env bash
# Malaka Pro — qo'lda backup (dev: SQLite; prod: pg_dump) [ADR-0025]
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="$HOME/backups/malakapro"
mkdir -p "$DEST"
STAMP="$(date +%F-%H%M)"

# DB
if [ -f api/prisma/malakapro.db ]; then
  cp -f api/prisma/malakapro.db "$DEST/db-$STAMP.db"
fi
# Kontent + yuklangan fayllar + .env
# [B9/O15] api/storage/ backup'ga KIRISHI shart: disk yo'qolsa DB'da storageKey
# qoladi-yu, baytlar yo'q (tiklab bo'lmas nomuvofiqlik). Kvitansiyalar noyob.
# `|| true` OLIB TASHLANDI — endi tar xatosi jim yutilmaydi.
BACKUP_PATHS=()
[ -d content ] && BACKUP_PATHS+=(content/)
[ -d api/storage ] && BACKUP_PATHS+=(api/storage/)
[ -f .env ] && BACKUP_PATHS+=(.env)
if [ ${#BACKUP_PATHS[@]} -gt 0 ]; then
  tar czf "$DEST/content-$STAMP.tgz" "${BACKUP_PATHS[@]}"
fi

echo "✅ backup -> $DEST/*-$STAMP.*"
echo "ℹ️  production (Postgres): pg_dump \"\$DATABASE_URL\" | gzip > \$DEST/db-$STAMP.sql.gz"
