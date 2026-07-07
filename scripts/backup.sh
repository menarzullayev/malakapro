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
# Kontent + .env
tar czf "$DEST/content-$STAMP.tgz" content/ .env 2>/dev/null || true

echo "✅ backup -> $DEST/*-$STAMP.*"
echo "ℹ️  production (Postgres): pg_dump \"\$DATABASE_URL\" | gzip > \$DEST/db-$STAMP.sql.gz"
