"use server";
import { redirect } from "next/navigation";
import { db, pedidosAdesao } from "@/db";
import { txt, obrigatorio } from "@/lib/forms";
import { bloqueado, ipCliente, registarFalha } from "@/lib/rate-limit";
import { PLANOS } from "./planos";
import { clientePorSubdominio } from "@/lib/auth";
import { RESERVED, SUBDOMAIN_RE, siteUrl } from "@/lib/config";

/** Pedido de adesão do site público. Fica na lista do super admin. */
export async function pedirAdesao(form: FormData) {
  if (txt(form, "website")) redirect("/?enviado=1#aderir"); // campo-armadilha para bots
  const chave = `adesao:${await ipCliente()}`;
  if (await bloqueado([chave])) redirect("/?erro=limite#aderir");
  const plano = txt(form, "plano");
  if (!PLANOS.some((p) => p.id === plano)) redirect("/?erro=1#aderir");
  const email = txt(form, "email", 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/?erro=email#aderir");
  let nome: string, empresa: string;
  try { nome = obrigatorio(form, "nome", 120); empresa = obrigatorio(form, "empresa", 160); }
  catch { redirect("/?erro=1#aderir"); }
  const n = Number(txt(form, "restaurantes"));
  await db.insert(pedidosAdesao).values({
    plano, nome, empresa, email, telefone: txt(form, "telefone", 40) || null,
    restaurantes: Number.isInteger(n) && n > 0 && n < 10000 ? n : null,
    mensagem: txt(form, "mensagem", 2000) || null,
  });
  await registarFalha([chave]); // conta pedidos por IP (máx. 5 em 15 min)
  redirect("/?enviado=1#aderir");
}

/** "Área de cliente": leva ao ecrã de entrada da empresa indicada. */
export async function irParaArea(form: FormData) {
  const sub = txt(form, "empresa", 63).toLowerCase().replace(/^https?:\/\//, "").split(".")[0];
  if (!SUBDOMAIN_RE.test(sub) || RESERVED.has(sub) || !(await clientePorSubdominio(sub))) {
    redirect(`/?area=naoencontrada&e=${encodeURIComponent(sub)}#entrar`);
  }
  redirect(siteUrl(sub, "/login"));
}
