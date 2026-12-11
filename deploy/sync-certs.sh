#!/usr/bin/env bash
# Garante que o certificado SSL cobre o domínio, o admin e todos os clientes.
# Corre de 5 em 5 minutos (cron instalado pelo install.sh): um cliente novo
# fica com HTTPS poucos minutos depois de ser criado no super admin.
set -euo pipefail
cd "$(dirname "$0")"; . ./.env
exec 9>/var/lock/haccp-certs.lock; flock -n 9 || exit 0

HOSTS=$(curl -fsS "http://127.0.0.1:${APP_PORT:-3100}/api/hosts" | sort -u)
[ -n "$HOSTS" ] || exit 1
PEM=/etc/letsencrypt/live/haccp/cert.pem
HAVE=""
[ -f "$PEM" ] && HAVE=$(openssl x509 -in "$PEM" -noout -ext subjectAltName | grep -o 'DNS:[^,]*' | cut -d: -f2 | tr -d ' ' | sort -u)
MISSING=$(comm -23 <(echo "$HOSTS") <(echo "$HAVE"))
[ -z "$MISSING" ] && exit 0

echo "A pedir certificado para: $(echo $MISSING)"
ARGS=(); for h in $HOSTS; do ARGS+=(-d "$h"); done
certbot certonly --webroot -w /var/www/certbot --cert-name haccp --expand \
  --non-interactive --agree-tos -m "$ACME_EMAIL" \
  --deploy-hook "systemctl reload nginx" "${ARGS[@]}"
bash ./nginx.sh com-ssl
