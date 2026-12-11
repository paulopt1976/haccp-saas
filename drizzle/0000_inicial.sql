CREATE TABLE "clientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"subdominio" text NOT NULL,
	"nif" text,
	"email" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clientes_subdominio_unique" UNIQUE("subdominio")
);
--> statement-breakpoint
CREATE TABLE "equipamentos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurante_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"t_min" real NOT NULL,
	"t_max" real NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nao_conformidades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurante_id" uuid NOT NULL,
	"origem" text NOT NULL,
	"descricao" text NOT NULL,
	"acao_corretiva" text,
	"verificacao" text,
	"estado" text DEFAULT 'aberta' NOT NULL,
	"criado_por" uuid,
	"fechado_por" uuid,
	"fechado_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rececoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurante_id" uuid NOT NULL,
	"fornecedor" text NOT NULL,
	"produto" text NOT NULL,
	"tipo" text NOT NULL,
	"temperatura" real,
	"lote" text,
	"validade" date,
	"embalagem_ok" boolean NOT NULL,
	"transporte_ok" boolean NOT NULL,
	"decisao" text NOT NULL,
	"problemas" text,
	"utilizador_id" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registos_limpeza" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurante_id" uuid NOT NULL,
	"tarefa_id" uuid NOT NULL,
	"feita" boolean NOT NULL,
	"utilizador_id" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registos_temperatura" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurante_id" uuid NOT NULL,
	"equipamento_id" uuid NOT NULL,
	"temperatura" real NOT NULL,
	"momento" text NOT NULL,
	"conforme" boolean NOT NULL,
	"observacoes" text,
	"utilizador_id" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restaurantes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cliente_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"plano" text DEFAULT 'Base' NOT NULL,
	"licenca_validade" date NOT NULL,
	"licenca_estado" text DEFAULT 'ativa' NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tarefas_limpeza" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurante_id" uuid NOT NULL,
	"area" text NOT NULL,
	"frequencia" text NOT NULL,
	"produto" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "utilizadores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"nome" text NOT NULL,
	"password_hash" text NOT NULL,
	"papel" text NOT NULL,
	"cliente_id" uuid,
	"restaurante_id" uuid,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utilizadores_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "equipamentos" ADD CONSTRAINT "equipamentos_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nao_conformidades" ADD CONSTRAINT "nao_conformidades_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nao_conformidades" ADD CONSTRAINT "nao_conformidades_criado_por_utilizadores_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."utilizadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nao_conformidades" ADD CONSTRAINT "nao_conformidades_fechado_por_utilizadores_id_fk" FOREIGN KEY ("fechado_por") REFERENCES "public"."utilizadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rececoes" ADD CONSTRAINT "rececoes_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rececoes" ADD CONSTRAINT "rececoes_utilizador_id_utilizadores_id_fk" FOREIGN KEY ("utilizador_id") REFERENCES "public"."utilizadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registos_limpeza" ADD CONSTRAINT "registos_limpeza_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registos_limpeza" ADD CONSTRAINT "registos_limpeza_tarefa_id_tarefas_limpeza_id_fk" FOREIGN KEY ("tarefa_id") REFERENCES "public"."tarefas_limpeza"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registos_limpeza" ADD CONSTRAINT "registos_limpeza_utilizador_id_utilizadores_id_fk" FOREIGN KEY ("utilizador_id") REFERENCES "public"."utilizadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registos_temperatura" ADD CONSTRAINT "registos_temperatura_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registos_temperatura" ADD CONSTRAINT "registos_temperatura_equipamento_id_equipamentos_id_fk" FOREIGN KEY ("equipamento_id") REFERENCES "public"."equipamentos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registos_temperatura" ADD CONSTRAINT "registos_temperatura_utilizador_id_utilizadores_id_fk" FOREIGN KEY ("utilizador_id") REFERENCES "public"."utilizadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurantes" ADD CONSTRAINT "restaurantes_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas_limpeza" ADD CONSTRAINT "tarefas_limpeza_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "utilizadores_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utilizadores" ADD CONSTRAINT "utilizadores_restaurante_id_restaurantes_id_fk" FOREIGN KEY ("restaurante_id") REFERENCES "public"."restaurantes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nc_rest_estado_idx" ON "nao_conformidades" USING btree ("restaurante_id","estado");--> statement-breakpoint
CREATE INDEX "rec_rest_data_idx" ON "rececoes" USING btree ("restaurante_id","criado_em");--> statement-breakpoint
CREATE INDEX "limp_rest_data_idx" ON "registos_limpeza" USING btree ("restaurante_id","criado_em");--> statement-breakpoint
CREATE INDEX "temp_rest_data_idx" ON "registos_temperatura" USING btree ("restaurante_id","criado_em");--> statement-breakpoint
CREATE INDEX "restaurantes_cliente_idx" ON "restaurantes" USING btree ("cliente_id");