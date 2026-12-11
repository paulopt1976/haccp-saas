#!/usr/bin/env bash
# Escreve a configuração nginx SÓ deste site (ficheiro próprio) e recarrega.
# Não toca nos outros sites. Se o certificado já existir, inclui o HTTPS.
# Uso: deploy/nginx.sh
set -euo pipefail
cd "$(dirname "$0")"; . ./.env
PORT=${APP_PORT:-3100}
# Onde pôr o ficheiro: nginx do Ubuntu/Debian, nginx genérico ou aaPanel.
ENABLED=""
if [ -d /etc/nginx/sites-available ]; then CONF=/etc/nginx/sites-available/haccp.conf; ENABLED=/etc/nginx/sites-enabled/haccp.conf
elif [ -d /etc/nginx/conf.d ]; then CONF=/etc/nginx/conf.d/haccp.conf
elif [ -d /www/server/panel/vhost/nginx ]; then CONF=/www/server/panel/vhost/nginx/haccp.conf   # aaPanel
else echo "Não encontrei a pasta de sites do nginx."; exit 1; fi
CERT=/etc/letsencrypt/live/haccp

proxy_block() { cat <<EOT
    client_max_body_size 10m;
    # Painéis como o aaPanel ligam o proxy_cache para todos os sites. A chave
    # da cache não inclui o host, por isso um subdomínio receberia a página
    # de outro (ex.: admin a mostrar a página pública). Esta app não usa cache.
    proxy_cache off;
    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
EOT
}

{
  echo "# Gerado por haccp-saas/deploy/nginx.sh — não editar à mão"
  echo "server {"
  echo "    listen 80;"
  echo "    listen [::]:80;"
  echo "    server_name $ROOT_DOMAIN *.$ROOT_DOMAIN;"
  echo "    location /.well-known/acme-challenge/ { root /var/www/certbot; }"
  if [ -f "$CERT/fullchain.pem" ]; then
    echo "    location / { return 301 https://\$host\$request_uri; }"
    echo "}"
    echo "server {"
    echo "    listen 443 ssl http2;"
    echo "    listen [::]:443 ssl http2;"
    echo "    server_name $ROOT_DOMAIN *.$ROOT_DOMAIN;"
    echo "    ssl_certificate $CERT/fullchain.pem;"
    echo "    ssl_certificate_key $CERT/privkey.pem;"
    proxy_block
  else
    proxy_block
  fi
  echo "}"
} > "$CONF.new"

mkdir -p /var/www/certbot
mv "$CONF.new" "$CONF"
[ -n "$ENABLED" ] && ln -sf "$CONF" "$ENABLED"
if ! nginx -t 2>/tmp/haccp-nginx-test; then
  cat /tmp/haccp-nginx-test
  echo "ERRO na configuração nginx. A remover a do HACCP para não afetar os outros sites."
  rm -f "$CONF" ${ENABLED:+"$ENABLED"}
  exit 1
fi
nginx -s reload
echo "nginx: $CONF"
