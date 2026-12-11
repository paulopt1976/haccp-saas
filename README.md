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

## Produção (a decidir)

- DNS curinga `*.DOMINIO` e certificado SSL curinga.
- Postgres alojado na UE.
- `SESSION_SECRET` com 32+ caracteres.
