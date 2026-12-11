#!/usr/bin/env bash
# Muda o domínio principal de uma instalação existente e remove o antigo
# (certificado e nginx do HACCP). Não toca nos outros sites.
#   bash deploy/mudar-dominio.sh gestaosst.com
set -euo pipefail
cd "$(dirname "$0")"
NOVO=${1:?Indique o novo domínio, ex.: gestaosst.com}
[ -f .env ] || { echo "Não há instalação (deploy/.env). Use bash deploy/install.sh."; exit 1; }
. ./.env
echo "Domínio atual: $ROOT_DOMAIN  ->  novo: $NOVO"

sed -i "s/^ROOT_DOMAIN=.*/ROOT_DOMAIN=$NOVO/" .env
# O certificado antigo só cobre o domínio antigo: apaga-o (é pedido um novo a seguir)
certbot delete --cert-name haccp --non-interactive 2>/dev/null || true
docker compose up -d --build
for i in $(seq 1 30); do curl -fsS "http://127.0.0.1:$APP_PORT/api/hosts" >/dev/null 2>&1 && break; sleep 2; done
# Reescreve haccp.conf só com o domínio novo (o antigo deixa de existir no nginx)
bash ./nginx.sh
bash ./sync-certs.sh
echo "Pronto: https://admin.$NOVO"
