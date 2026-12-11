"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, utilizadores, restaurantes } from "@/db";
import { exigirGestor } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { obrigatorio, txt } from "@/lib/forms";

export async function criarUtilizador(sub: string, form: FormData) {
  const { cliente } = await exigirGestor(sub);
  const papel = txt(form, "papel") === "gestor" ? "gestor" : "equipa";
  const rid = txt(form, "restauranteId") || null;
  if (rid) {
    const [r] = await db.select().from(restaurantes).where(and(eq(restaurantes.id, rid), eq(restaurantes.clienteId, cliente.id)));
    if (!r) throw new Error("Restaurante inválido.");
  }
  const password = obrigatorio(form, "password", 200);
  if (password.length < 8) throw new Error("A palavra-passe tem de ter pelo menos 8 caracteres.");
  await db.insert(utilizadores).values({
    email: obrigatorio(form, "email").toLowerCase(), nome: obrigatorio(form, "nome"), papel,
    clienteId: cliente.id, restauranteId: papel === "equipa" ? rid : null, passwordHash: await hashPassword(password),
  });
  revalidatePath("/", "layout");
}

export async function definirAtivo(sub: string, uid: string, ativo: boolean) {
  const { u, cliente } = await exigirGestor(sub);
  if (uid === u.id) throw new Error("Não pode desativar a sua própria conta.");
  await db.update(utilizadores).set({ ativo }).where(and(eq(utilizadores.id, uid), eq(utilizadores.clienteId, cliente.id)));
  revalidatePath("/", "layout");
}

export async function definirPin(sub: string, uid: string, form: FormData) {
  const { cliente } = await exigirGestor(sub);
  const pin = txt(form, "pin");
  if (!/^\d{4,6}$/.test(pin)) throw new Error("O PIN tem de ter 4 a 6 algarismos.");
  await db.update(utilizadores).set({ pinHash: await hashPassword(pin) })
    .where(and(eq(utilizadores.id, uid), eq(utilizadores.clienteId, cliente.id), eq(utilizadores.papel, "equipa")));
  revalidatePath("/", "layout");
}
