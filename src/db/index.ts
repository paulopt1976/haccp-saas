import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Durante o "next build" (ex.: dentro do Docker) não há base de dados:
// o postgres.js só liga na primeira consulta, por isso basta não falhar aqui.
const url = process.env.DATABASE_URL;
if (!url && process.env.NEXT_PHASE !== "phase-production-build") throw new Error("DATABASE_URL não definido");

const g = globalThis as unknown as { _pg?: ReturnType<typeof postgres> };
const client = g._pg ?? postgres(url ?? "postgres://build-sem-bd/invalida", { max: 10 });
if (process.env.NODE_ENV !== "production") g._pg = client;

export const db = drizzle(client, { schema });
export * from "./schema";
