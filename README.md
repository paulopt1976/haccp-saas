# HACCP SaaS

Software de registos HACCP para restauração, vendido como serviço a vários clientes.

## Modelo

- **Super admin** (`admin.DOMINIO`): cria clientes, emite, renova e suspende licenças.
- **Cliente** (`cliente.DOMINIO`): cada cliente tem o seu subdomínio e pode ter vários restaurantes.
- **Licença**: uma por restaurante, com plano e validade. Com a licença suspensa ou expirada, os registos antigos continuam visíveis mas não se criam novos.
- **Perfis no cliente**: gestor (configura, gere a equipa, fecha não conformidades) e equipa (faz os registos).

Registos: temperaturas de frio, receção de mercadorias, plano de limpeza e não conformidades com ação corretiva.

## Como funciona o subdomínio

`src/proxy.ts` lê o host do pedido e reescreve o caminho:

| Host | Rota interna |
|---|---|
| `DOMINIO` | `/site/...` |
| `admin.DOMINIO` | `/admin/...` |
| `cliente.DOMINIO` | `/t/cliente/...` |

O domínio vem da variável `ROOT_DOMAIN`, por isso muda-se sem alterar código. A sessão fica presa ao subdomínio onde se fez login, e cada consulta filtra pelo cliente e restaurante do utilizador.

## Desenvolvimento

Precisa de Node 22+ e Postgres.

```bash
cp .env.example .env        # preencher DATABASE_URL, SESSION_SECRET e o super admin
npm install
npm run db:migrate
npm run seed -- --demo      # super admin + cliente "demo"
npm run dev
```

Em desenvolvimento os subdomínios de `localhost` resolvem sozinhos:

- http://admin.haccp.localhost:3000 (super admin)
- http://demo.haccp.localhost:3000 (`gestor@demo.pt` ou `equipa@demo.pt`, palavra-passe `demo12345`)

Alterações ao esquema: editar `src/db/schema.ts`, depois `npm run db:generate` e `npm run db:migrate`.

## Produção num VPS com nginx

O VPS já tem nginx com outros sites, por isso a app corre em Docker (`deploy/docker-compose.yml`: Postgres + app) e escuta só em `127.0.0.1`. O nginx do VPS faz o HTTPS e encaminha para ela. A instalação só cria ficheiros próprios (`haccp.conf` na pasta de sites do nginx, incluindo a do aaPanel em `/www/server/panel/vhost/nginx/`, e `/etc/cron.d/haccp-certs`) e testa o nginx antes de recarregar.

Certificados: um certificado Let's Encrypt cobre o domínio, o `admin` e todos os subdomínios de clientes. `deploy/sync-certs.sh` corre de 5 em 5 minutos, pergunta à app a lista de hosts (`/api/hosts`, só acessível localmente) e alarga o certificado quando aparece um cliente novo.

1. **DNS:** dois registos A a apontar para o IP do VPS: `DOMINIO` e `*.DOMINIO`.
2. No VPS, dentro do repositório: `bash deploy/install.sh`.
3. Atualizar mais tarde: `bash deploy/update.sh`.
4. Mudar de domínio: `bash deploy/mudar-dominio.sh novo-dominio.pt` (apaga o certificado e a configuração nginx do domínio antigo).

Cópias de segurança: `deploy/backup.sh` corre todos os dias às 03:30 (cron) e guarda 30 dias em `/opt/haccp-backups`. Convém copiar essa pasta para fora do VPS de vez em quando. Restaurar:

```bash
gunzip -c /opt/haccp-backups/FICHEIRO.sql.gz | docker compose -f deploy/docker-compose.yml exec -T db psql -U haccp haccp
```

Segurança: login bloqueado 15 minutos após 5 falhas por conta (20 por IP), cabeçalhos de segurança (HSTS, frame-ancestors, nosniff), sessões presas ao subdomínio e contas desativadas perdem o acesso de imediato.
