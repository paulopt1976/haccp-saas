import "server-only";
import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, utilizadores, clientes, restaurantes } from "@/db";
import { lerSessao } from "./session";
import { hoje } from "./dates";

export const utilizadorAtual = cache(async () => {
  const s = await lerSessao();
  if (!s) return null;
  const [u] = await db.select().from(utilizadores).where(and(eq(utilizadores.id, s.uid), eq(utilizadores.ativo, true)));
  return u ?? null;
});

export async function exigirSuperAdmin() {
  const u = await utilizadorAtual();
  if (!u || u.papel !== "super_admin") redirect("/login");
  return u;
}

export const clientePorSubdominio = cache(async (sub: string) => {
  const [c] = await db.select().from(clientes).where(eq(clientes.subdominio, sub));
  return c ?? null;
});

/** Utilizador autenticado que pertence ao cliente deste subdomínio. */
export async function exigirCliente(sub: string) {
  const cliente = await clientePorSubdominio(sub);
  if (!cliente) notFound();
  const u = await utilizadorAtual();
  if (!u || u.clienteId !== cliente.id) redirect("/login");
  return { u, cliente };
}

export async function exigirGestor(sub: string) {
  const r = await exigirCliente(sub);
  if (r.u.papel !== "gestor") notFound();
  return r;
}

export function licencaValida(r: { licencaEstado: string; licencaValidade: string }) {
  return r.licencaEstado === "ativa" && r.licencaValidade >= hoje();
}

/** Restaurante do cliente a que o utilizador tem acesso. */
export async function exigirRestaurante(sub: string, rid: string) {
  const { u, cliente } = await exigirCliente(sub);
  if (!/^[0-9a-f-]{36}$/i.test(rid)) notFound();
  const [r] = await db.select().from(restaurantes).where(and(eq(restaurantes.id, rid), eq(restaurantes.clienteId, cliente.id)));
  if (!r) notFound();
  if (u.papel === "equipa" && u.restauranteId && u.restauranteId !== r.id) notFound();
  return { u, cliente, r, ativa: licencaValida(r) };
}

/** Para ações que gravam: além do acesso, exige licença válida. */
export async function exigirRestauranteAtivo(sub: string, rid: string) {
  const ctx = await exigirRestaurante(sub, rid);
  if (!ctx.ativa) throw new Error("Licença suspensa ou expirada: não é possível criar registos.");
  return ctx;
}
