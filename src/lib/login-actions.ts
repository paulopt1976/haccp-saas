"use server";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, utilizadores, restaurantes } from "@/db";
import { verifyPassword } from "./password";
import { criarSessao, terminarSessao, lerTablet } from "./session";
import { clientePorSubdominio } from "./auth";
import { txt } from "./forms";
import { bloqueado, registarFalha, limparFalhas, ipCliente } from "./rate-limit";

/** area = "admin" ou o subdomínio do cliente. */
export async function entrar(area: string, form: FormData) {
  const email = txt(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const chaves = [`email:${area}:${email}`, `ip:${await ipCliente()}`];
  if (await bloqueado(chaves)) redirect("/login?erro=bloqueado");
  const [u] = await db.select().from(utilizadores).where(eq(utilizadores.email, email));
  const ok = u && u.ativo && (await verifyPassword(password, u.passwordHash));
  let permitido = false;
  if (ok && area === "admin") permitido = u.papel === "super_admin";
  else if (ok) {
    const c = await clientePorSubdominio(area);
    permitido = !!c && u.clienteId === c.id;
  }
  if (!permitido) {
    await registarFalha(chaves);
    redirect("/login?erro=1");
  }
  await limparFalhas(chaves[0]);
  await criarSessao(u!.id);
  redirect("/");
}

export async function sair() {
  await terminarSessao();
  redirect("/login");
}

/** Login rápido da equipa num tablet ativado: escolhe o nome e escreve o PIN. */
export async function entrarComPin(sub: string, form: FormData) {
  const c = await clientePorSubdominio(sub);
  const t = await lerTablet();
  if (!c || !t || t.cid !== c.id) redirect("/login");
  const uid = txt(form, "uid");
  const pin = String(form.get("pin") ?? "");
  const chaves = [`pin:${uid}`, `ip:${await ipCliente()}`];
  if (await bloqueado(chaves)) redirect("/login?erro=bloqueado");
  const [r] = await db.select().from(restaurantes).where(and(eq(restaurantes.id, t.rid), eq(restaurantes.clienteId, c.id)));
  const [u] = /^[0-9a-f-]{36}$/i.test(uid)
    ? await db.select().from(utilizadores).where(and(eq(utilizadores.id, uid), eq(utilizadores.clienteId, c.id)))
    : [];
  const ok = r && u && u.ativo && u.papel === "equipa" && u.pinHash
    && (!u.restauranteId || u.restauranteId === r.id) && (await verifyPassword(pin, u.pinHash));
  if (!ok) {
    await registarFalha(chaves);
    redirect("/login?erro=pin");
  }
  await limparFalhas(chaves[0]);
  await criarSessao(u.id);
  redirect(`/r/${r.id}`);
}
