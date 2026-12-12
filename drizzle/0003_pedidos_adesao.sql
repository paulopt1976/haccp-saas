CREATE TABLE "pedidos_adesao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plano" text NOT NULL,
	"nome" text NOT NULL,
	"empresa" text NOT NULL,
	"email" text NOT NULL,
	"telefone" text,
	"restaurantes" integer,
	"mensagem" text,
	"tratado" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
