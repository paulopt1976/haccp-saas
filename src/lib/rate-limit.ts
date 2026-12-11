import "server-only";
import { headers } from "next/headers";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, tentativasLogin } from "@/db";

const JANELA_MIN = 15;
const MAX_TENTATIVAS = 5;

/** IP do cliente (o nginx põe X-Real-IP). */
export async function ipCliente() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido";
}

const desde = () => new Date(Date.now() - JANELA_MIN * 60_000);

async function contar(chave: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(tentativasLogin)
    .where(and(eq(tentativasLogin.chave, chave), gte(tentativasLogin.criadoEm, desde())));
  return r?.n ?? 0;
}

/** true se esta conta ou este IP já falharam demasiadas vezes nos últimos 15 minutos. */
export async function bloqueado(chaves: string[]) {
  for (const c of chaves) if ((await contar(c)) >= (c.startsWith("ip:") ? MAX_TENTATIVAS * 4 : MAX_TENTATIVAS)) return true;
  return false;
}

export async function registarFalha(chaves: string[]) {
  await db.insert(tentativasLogin).values(chaves.map((chave) => ({ chave })));
  // Limpeza ocasional de registos antigos
  if (Math.random() < 0.05) await db.delete(tentativasLogin).where(lt(tentativasLogin.criadoEm, new Date(Date.now() - 86_400_000)));
}

export async function limparFalhas(chave: string) {
  await db.delete(tentativasLogin).where(eq(tentativasLogin.chave, chave));
}
