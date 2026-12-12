"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, clientes, restaurantes, utilizadores, pedidosAdesao } from "@/db";
import { exigirSuperAdmin } from "@/lib/auth";
import { RESERVED, SUBDOMAIN_RE } from "@/lib/config";
import { hashPassword } from "@/lib/password";
import { obrigatorio, txt, dataISO } from "@/lib/forms";
import { hoje } from "@/lib/dates";

export async function criarCliente(form: FormData) {
  await exigirSuperAdmin();
  const sub = obrigatorio(form, "subdominio", 32).toLowerCase();
  if (!SUBDOMAIN_RE.test(sub) || RESERVED.has(sub)) throw new Error("Subdomínio inválido ou reservado.");
  const gestorEmail = obrigatorio(form, "gestorEmail").toLowerCase();
  const gestorPassword = obrigatorio(form, "gestorPassword", 200);
  if (gestorPassword.length < 8) throw new Error("A palavra-passe do gestor tem de ter pelo menos 8 caracteres.");
  await db.transaction(async (tx) => {
    const [c] = await tx.insert(clientes).values({
      nome: obrigatorio(form, "nome"), subdominio: sub, nif: txt(form, "nif") || null, email: gestorEmail,
    }).returning();
    await tx.insert(utilizadores).values({
      email: gestorEmail, nome: txt(form, "gestorNome") || "Gestor", papel: "gestor",
      clienteId: c.id, passwordHash: await hashPassword(gestorPassword),
    });
  });
  revalidatePath("/admin");
}

export async function criarRestaurante(form: FormData) {
  await exigirSuperAdmin();
  const validade = dataISO(form, "validade");
  if (!validade) throw new Error("Indique a validade da licença.");
  await db.insert(restaurantes).values({
    clienteId: obrigatorio(form, "clienteId"), nome: obrigatorio(form, "nome"),
    plano: txt(form, "plano") || "Base", licencaValidade: validade,
  });
  revalidatePath("/admin");
}

export async function definirEstado(id: string, estado: "ativa" | "suspensa") {
  await exigirSuperAdmin();
  await db.update(restaurantes).set({ licencaEstado: estado }).where(eq(restaurantes.id, id));
  revalidatePath("/admin");
}

export async function renovar(id: string) {
  await exigirSuperAdmin();
  const [r] = await db.select().from(restaurantes).where(eq(restaurantes.id, id));
  if (!r) return;
  const base = r.licencaValidade > hoje() ? r.licencaValidade : hoje();
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  await db.update(restaurantes).set({ licencaValidade: d.toISOString().slice(0, 10), licencaEstado: "ativa" }).where(eq(restaurantes.id, id));
  revalidatePath("/admin");
}

export async function marcarPedido(id: string, tratado: boolean) {
  await exigirSuperAdmin();
  await db.update(pedidosAdesao).set({ tratado }).where(eq(pedidosAdesao.id, id));
  revalidatePath("/");
}
