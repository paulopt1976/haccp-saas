#!/usr/bin/env bash
# Cópia de segurança diária da base de dados (cron instalado pelo install.sh).
# Guarda em /opt/haccp-backups e mantém os últimos 30 dias.
# Restaurar:  gunzip -c FICHEIRO.sql.gz | docker compose -f deploy/docker-compose.yml exec -T db psql -U haccp haccp
set -euo pipefail
cd "$(dirname "$0")"
DEST=${BACKUP_DIR:-/opt/haccp-backups}
mkdir -p "$DEST"; chmod 700 "$DEST"
F="$DEST/haccp-$(date +%F-%H%M).sql.gz"
docker compose exec -T db pg_dump -U haccp --clean --if-exists haccp | gzip > "$F.tmp"
mv "$F.tmp" "$F"
find "$DEST" -name 'haccp-*.sql.gz' -mtime +30 -delete
echo "Cópia: $F ($(du -h "$F" | cut -f1))"
