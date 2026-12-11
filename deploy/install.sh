#!/usr/bin/env bash
# Instalação no VPS (Ubuntu/Debian). Correr como root, dentro da pasta do repositório:
#   bash deploy/install.sh
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v docker >/dev/null; then
  echo "A instalar Docker..."
  curl -fsSL https://get.docker.com | sh
fi

for p in 80 443; do
  if ss -ltnH "sport = :$p" | grep -q .; then
    echo "ATENÇÃO: a porta $p já está ocupada por outro serviço:"; ss -ltnp "sport = :$p"
    echo "Pare esse serviço (ex.: systemctl stop nginx apache2) ou fale comigo antes de continuar."; exit 1
  fi
done

if [ ! -f .env ]; then
  read -rp "Domínio principal [haccp.paulomartins.vip]: " DOM; DOM=${DOM:-haccp.paulomartins.vip}
  read -rp "Email para os certificados SSL e login do super admin: " EMAIL
  while :; do
    read -rsp "Palavra-passe do super admin (12+ caracteres): " PW; echo
    [ ${#PW} -ge 12 ] && break; echo "Demasiado curta."
  done
  umask 077
  cat > .env <<EOT
ROOT_DOMAIN=$DOM
ACME_EMAIL=$EMAIL
POSTGRES_PASSWORD=$(openssl rand -hex 24)
SESSION_SECRET=$(openssl rand -base64 48 | tr -d '\n')
SUPERADMIN_EMAIL=$EMAIL
SUPERADMIN_PASSWORD=$PW
EOT
  echo "Configuração guardada em deploy/.env"
fi

docker compose up -d --build
echo "A criar o super admin..."
docker compose exec -T app npm run seed
# A palavra-passe já não é precisa depois de criado o utilizador
sed -i 's/^SUPERADMIN_PASSWORD=.*/SUPERADMIN_PASSWORD=/' .env

. ./.env
echo
echo "Pronto. Abra https://admin.$ROOT_DOMAIN (o primeiro acesso demora alguns segundos a obter o certificado)."
