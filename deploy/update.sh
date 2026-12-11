#!/usr/bin/env bash
# Atualizar para a versão mais recente do GitHub: bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
cd deploy && docker compose up -d --build
docker image prune -f >/dev/null
echo "Atualizado."
