#!/usr/bin/env bash
# Instalação num VPS Ubuntu/Debian que já tem nginx e outros sites.
# Correr como root, dentro da pasta do repositório: bash deploy/install.sh
# Só cria ficheiros próprios (/etc/nginx/sites-available/haccp.conf,
# /etc/cron.d/haccp-certs) e não mexe na configuração dos outros sites.
set -euo pipefail
cd "$(dirname "$0")"
DIR=$(pwd)

command -v nginx >/dev/null || { echo "nginx não encontrado."; exit 1; }
command -v docker >/dev/null || { echo "A instalar Docker..."; curl -fsSL https://get.docker.com | sh; }
command -v certbot >/dev/null || { echo "A instalar certbot..."; apt-get update -qq && apt-get install -y -qq certbot; }

if [ ! -f .env ]; then
  # A palavra-passe da BD fica gravada no volume na 1.ª instalação: um .env novo não lhe acede.
  if docker volume inspect haccp_db >/dev/null 2>&1; then
    echo "Já existe a base de dados de uma instalação anterior (volume haccp_db), mas não há deploy/.env."
    echo "Se essa base de dados não tem nada que interesse, apague-a com:"
    echo "  cd $(pwd) && docker compose down -v"
    echo "e volte a correr este script."
    exit 1
  fi
  read -rp "Domínio principal [gestaosst.com]: " DOM; DOM=${DOM:-gestaosst.com}
  PORT=3100
  while ss -ltnH "sport = :$PORT" | grep -q .; do PORT=$((PORT+1)); done
  read -rp "Email (certificados SSL e login do super admin): " EMAIL
  umask 077
  cat > .env <<EOT
ROOT_DOMAIN=$DOM
APP_PORT=$PORT
ACME_EMAIL=$EMAIL
POSTGRES_PASSWORD=$(openssl rand -hex 24)
SESSION_SECRET=$(openssl rand -base64 48 | tr -d '\n')
SUPERADMIN_EMAIL=$EMAIL
EOT
  echo "Configuração guardada em deploy/.env (app na porta local $PORT)"
fi
. ./.env

echo "1/4 A arrancar a base de dados e a app..."
docker compose up -d --build
for i in $(seq 1 30); do curl -fsS "http://127.0.0.1:$APP_PORT/api/hosts" >/dev/null 2>&1 && break; sleep 2; done

echo "2/4 A criar o super admin..."
# A palavra-passe nunca é gravada em ficheiro: passa só para o comando que cria o utilizador.
if [ ! -f .admin-criado ]; then
  while :; do
    read -rsp "Palavra-passe do super admin (12+ caracteres, qualquer caráter): " PW; echo
    [ ${#PW} -ge 12 ] && break; echo "Demasiado curta."
  done
  SUPERADMIN_PASSWORD="$PW" docker compose exec -T -e SUPERADMIN_PASSWORD app npm run seed
  unset PW
  touch .admin-criado
fi

echo "3/4 A configurar o nginx (só o site HACCP)..."
bash ./nginx.sh

echo "4/4 A pedir o certificado SSL..."
bash ./sync-certs.sh
echo "*/5 * * * * root bash $DIR/sync-certs.sh >> /var/log/haccp-certs.log 2>&1" > /etc/cron.d/haccp-certs
echo "30 3 * * * root bash $DIR/backup.sh >> /var/log/haccp-backup.log 2>&1" > /etc/cron.d/haccp-backup
echo "Cópias de segurança diárias às 03:30 em /opt/haccp-backups"

echo
echo "Pronto: https://admin.$ROOT_DOMAIN"
