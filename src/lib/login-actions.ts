"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, utilizadores } from "@/db";
import { verifyPassword } from "./password";
import { criarSessao, terminarSessao } from "./session";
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
