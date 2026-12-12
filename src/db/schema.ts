import { pgTable, uuid, text, timestamp, real, boolean, date, index, integer } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const criadoEm = () => timestamp("criado_em", { withTimezone: true }).notNull().defaultNow();

/** Um cliente = uma empresa = um subdomínio (ex.: sabores.dominio.pt). */
export const clientes = pgTable("clientes", {
  id: id(),
  nome: text("nome").notNull(),
  subdominio: text("subdominio").notNull().unique(),
  nif: text("nif"),
  email: text("email"),
  criadoEm: criadoEm(),
});

/** Cada restaurante de um cliente tem a sua licença. */
export const restaurantes = pgTable("restaurantes", {
  id: id(),
  clienteId: uuid("cliente_id").notNull().references(() => clientes.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  plano: text("plano").notNull().default("Base"),
  licencaValidade: date("licenca_validade").notNull(),
  licencaEstado: text("licenca_estado", { enum: ["ativa", "suspensa"] }).notNull().default("ativa"),
  criadoEm: criadoEm(),
}, (t) => [index("restaurantes_cliente_idx").on(t.clienteId)]);

export const PAPEIS = ["super_admin", "gestor", "equipa"] as const;
export type Papel = (typeof PAPEIS)[number];

export const utilizadores = pgTable("utilizadores", {
  id: id(),
  email: text("email").notNull().unique(),
  nome: text("nome").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** PIN curto (equipa), para entrar num tablet ativado pelo gestor */
  pinHash: text("pin_hash"),
  papel: text("papel", { enum: PAPEIS }).notNull(),
  /** null só para super_admin */
  clienteId: uuid("cliente_id").references(() => clientes.id, { onDelete: "cascade" }),
  /** equipa: restaurante onde trabalha (null = todos os do cliente) */
  restauranteId: uuid("restaurante_id").references(() => restaurantes.id, { onDelete: "set null" }),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: criadoEm(),
});

const rest = () => uuid("restaurante_id").notNull().references(() => restaurantes.id, { onDelete: "cascade" });
const autor = (n = "utilizador_id") => uuid(n).references(() => utilizadores.id, { onDelete: "set null" });

export const equipamentos = pgTable("equipamentos", {
  id: id(),
  restauranteId: rest(),
  nome: text("nome").notNull(),
  tMin: real("t_min").notNull(),
  tMax: real("t_max").notNull(),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: criadoEm(),
});

export const tarefasLimpeza = pgTable("tarefas_limpeza", {
  id: id(),
  restauranteId: rest(),
  area: text("area").notNull(),
  frequencia: text("frequencia", { enum: ["diaria", "semanal"] }).notNull(),
  produto: text("produto"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: criadoEm(),
});

export const registosTemperatura = pgTable("registos_temperatura", {
  id: id(),
  restauranteId: rest(),
  equipamentoId: uuid("equipamento_id").notNull().references(() => equipamentos.id, { onDelete: "cascade" }),
  temperatura: real("temperatura").notNull(),
  momento: text("momento").notNull(),
  conforme: boolean("conforme").notNull(),
  observacoes: text("observacoes"),
  utilizadorId: autor(),
  criadoEm: criadoEm(),
}, (t) => [index("temp_rest_data_idx").on(t.restauranteId, t.criadoEm)]);

export const rececoes = pgTable("rececoes", {
  id: id(),
  restauranteId: rest(),
  fornecedor: text("fornecedor").notNull(),
  produto: text("produto").notNull(),
  tipo: text("tipo", { enum: ["refrigerado", "congelado", "seco"] }).notNull(),
  temperatura: real("temperatura"),
  lote: text("lote"),
  validade: date("validade"),
  embalagemOk: boolean("embalagem_ok").notNull(),
  transporteOk: boolean("transporte_ok").notNull(),
  decisao: text("decisao", { enum: ["aceite", "rejeitado", "condicional"] }).notNull(),
  problemas: text("problemas"),
  utilizadorId: autor(),
  criadoEm: criadoEm(),
}, (t) => [index("rec_rest_data_idx").on(t.restauranteId, t.criadoEm)]);

export const registosLimpeza = pgTable("registos_limpeza", {
  id: id(),
  restauranteId: rest(),
  tarefaId: uuid("tarefa_id").notNull().references(() => tarefasLimpeza.id, { onDelete: "cascade" }),
  feita: boolean("feita").notNull(),
  utilizadorId: autor(),
  criadoEm: criadoEm(),
}, (t) => [index("limp_rest_data_idx").on(t.restauranteId, t.criadoEm)]);

export const naoConformidades = pgTable("nao_conformidades", {
  id: id(),
  restauranteId: rest(),
  origem: text("origem").notNull(),
  descricao: text("descricao").notNull(),
  acaoCorretiva: text("acao_corretiva"),
  verificacao: text("verificacao"),
  estado: text("estado", { enum: ["aberta", "fechada"] }).notNull().default("aberta"),
  criadoPor: autor("criado_por"),
  fechadoPor: autor("fechado_por"),
  fechadoEm: timestamp("fechado_em", { withTimezone: true }),
  criadoEm: criadoEm(),
}, (t) => [index("nc_rest_estado_idx").on(t.restauranteId, t.estado)]);

/** Tentativas de login falhadas, para travar ataques de força bruta. */
export const tentativasLogin = pgTable("tentativas_login", {
  id: id(),
  chave: text("chave").notNull(),
  criadoEm: criadoEm(),
}, (t) => [index("tentativas_chave_data_idx").on(t.chave, t.criadoEm)]);

/** Pedidos de adesão vindos do site público (um dos 3 planos). */
export const pedidosAdesao = pgTable("pedidos_adesao", {
  id: id(),
  plano: text("plano").notNull(),
  nome: text("nome").notNull(),
  empresa: text("empresa").notNull(),
  email: text("email").notNull(),
  telefone: text("telefone"),
  restaurantes: integer("restaurantes"),
  mensagem: text("mensagem"),
  tratado: boolean("tratado").notNull().default(false),
  criadoEm: criadoEm(),
});
