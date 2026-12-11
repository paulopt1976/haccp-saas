"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import {
  db, equipamentos, tarefasLimpeza, registosTemperatura, rececoes, registosLimpeza, naoConformidades,
} from "@/db";
import { exigirRestaurante, exigirRestauranteAtivo } from "@/lib/auth";
import { obrigatorio, txt, num, dataISO } from "@/lib/forms";
import { hoje } from "@/lib/dates";
import { ativarTablet, desativarTablet } from "@/lib/session";

/** Limites na receção (suposição a validar com o plano HACCP de cada cliente). */
const LIMITE_RECECAO = { refrigerado: 5, congelado: -15 } as const;

const refresh = () => revalidatePath("/", "layout");

export async function registarTemperatura(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  const eqId = obrigatorio(form, "equipamentoId");
  const [e] = await db.select().from(equipamentos).where(and(eq(equipamentos.id, eqId), eq(equipamentos.restauranteId, rid)));
  if (!e) throw new Error("Equipamento desconhecido.");
  const t = num(form, "temperatura");
  if (t === null) throw new Error("Indique a temperatura.");
  const conforme = t >= e.tMin && t <= e.tMax;
  await db.transaction(async (tx) => {
    await tx.insert(registosTemperatura).values({
      restauranteId: rid, equipamentoId: e.id, temperatura: t, momento: txt(form, "momento") || "Outro",
      conforme, observacoes: txt(form, "observacoes") || null, utilizadorId: u.id,
    });
    if (!conforme) await tx.insert(naoConformidades).values({
      restauranteId: rid, origem: "Temperatura", criadoPor: u.id,
      descricao: `${e.nome}: ${t} °C (limite ${e.tMin} a ${e.tMax} °C)`,
      acaoCorretiva: txt(form, "acaoCorretiva") || null,
    });
  });
  refresh();
}

export async function registarRececao(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  const tipo = txt(form, "tipo") as "refrigerado" | "congelado" | "seco";
  if (!["refrigerado", "congelado", "seco"].includes(tipo)) throw new Error("Tipo inválido.");
  const decisao = txt(form, "decisao") as "aceite" | "rejeitado" | "condicional";
  if (!["aceite", "rejeitado", "condicional"].includes(decisao)) throw new Error("Decisão inválida.");
  const t = num(form, "temperatura");
  const validade = dataISO(form, "validade");
  const embalagemOk = txt(form, "embalagem") !== "nok";
  const transporteOk = txt(form, "transporte") !== "nok";
  const prob: string[] = [];
  if (tipo !== "seco") {
    const lim = LIMITE_RECECAO[tipo];
    if (t === null) prob.push("temperatura não medida");
    else if (t > lim) prob.push(`temperatura ${t} °C acima de ${lim} °C`);
  }
  if (validade && validade < hoje()) prob.push("validade ultrapassada");
  if (!embalagemOk) prob.push("embalagem/rotulagem não conforme");
  if (!transporteOk) prob.push("transporte não conforme");
  const fornecedor = obrigatorio(form, "fornecedor"), produto = obrigatorio(form, "produto");
  await db.transaction(async (tx) => {
    await tx.insert(rececoes).values({
      restauranteId: rid, fornecedor, produto, tipo, temperatura: t, lote: txt(form, "lote") || null, validade,
      embalagemOk, transporteOk, decisao, problemas: prob.join("; ") || null, utilizadorId: u.id,
    });
    if (prob.length || decisao !== "aceite") await tx.insert(naoConformidades).values({
      restauranteId: rid, origem: "Receção", criadoPor: u.id,
      descricao: `${fornecedor} · ${produto}: ${prob.join("; ") || `decisão: ${decisao}`}`,
      acaoCorretiva: decisao === "rejeitado" ? "Produto devolvido ao fornecedor" : null,
    });
  });
  refresh();
}

export async function registarLimpeza(sub: string, rid: string, tarefaId: string, feita: boolean) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  const [t] = await db.select().from(tarefasLimpeza).where(and(eq(tarefasLimpeza.id, tarefaId), eq(tarefasLimpeza.restauranteId, rid)));
  if (!t) throw new Error("Tarefa desconhecida.");
  await db.transaction(async (tx) => {
    await tx.insert(registosLimpeza).values({ restauranteId: rid, tarefaId, feita, utilizadorId: u.id });
    if (!feita) await tx.insert(naoConformidades).values({
      restauranteId: rid, origem: "Limpeza", criadoPor: u.id, descricao: `Limpeza não realizada: ${t.area}`,
    });
  });
  refresh();
}

export async function registarNC(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  await db.insert(naoConformidades).values({
    restauranteId: rid, origem: obrigatorio(form, "origem"), descricao: obrigatorio(form, "descricao", 1000),
    acaoCorretiva: txt(form, "acaoCorretiva", 1000) || null, criadoPor: u.id,
  });
  refresh();
}

/** Fechar uma NC é tarefa do gestor (suposição a confirmar). */
export async function fecharNC(sub: string, rid: string, ncId: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  if (u.papel !== "gestor") throw new Error("Só o gestor pode fechar não conformidades.");
  await db.update(naoConformidades).set({
    acaoCorretiva: obrigatorio(form, "acaoCorretiva", 1000), verificacao: obrigatorio(form, "verificacao", 1000),
    estado: "fechada", fechadoPor: u.id, fechadoEm: new Date(),
  }).where(and(eq(naoConformidades.id, ncId), eq(naoConformidades.restauranteId, rid), eq(naoConformidades.estado, "aberta")));
  refresh();
}

// Configuração (gestor)
async function exigirGestorRest(sub: string, rid: string) {
  const ctx = await exigirRestaurante(sub, rid);
  if (ctx.u.papel !== "gestor") throw new Error("Só o gestor pode alterar a configuração.");
  return ctx;
}

export async function criarEquipamento(sub: string, rid: string, form: FormData) {
  await exigirGestorRest(sub, rid);
  const tMin = num(form, "tMin"), tMax = num(form, "tMax");
  if (tMin === null || tMax === null || tMin > tMax) throw new Error("Limites inválidos.");
  await db.insert(equipamentos).values({ restauranteId: rid, nome: obrigatorio(form, "nome"), tMin, tMax });
  refresh();
}

export async function desativarEquipamento(sub: string, rid: string, id: string) {
  await exigirGestorRest(sub, rid);
  await db.update(equipamentos).set({ ativo: false }).where(and(eq(equipamentos.id, id), eq(equipamentos.restauranteId, rid)));
  refresh();
}

export async function criarTarefa(sub: string, rid: string, form: FormData) {
  await exigirGestorRest(sub, rid);
  const frequencia = txt(form, "frequencia") === "semanal" ? "semanal" : "diaria";
  await db.insert(tarefasLimpeza).values({ restauranteId: rid, area: obrigatorio(form, "area"), frequencia, produto: txt(form, "produto") || null });
  refresh();
}

export async function desativarTarefa(sub: string, rid: string, id: string) {
  await exigirGestorRest(sub, rid);
  await db.update(tarefasLimpeza).set({ ativo: false }).where(and(eq(tarefasLimpeza.id, id), eq(tarefasLimpeza.restauranteId, rid)));
  refresh();
}

/** Liga este dispositivo ao restaurante: no ecrã de entrada aparece o login por PIN. */
export async function ativarEsteTablet(sub: string, rid: string) {
  const { cliente } = await exigirGestorRest(sub, rid);
  await ativarTablet({ cid: cliente.id, rid });
  refresh();
}

export async function desativarEsteTablet(sub: string, rid: string) {
  await exigirGestorRest(sub, rid);
  await desativarTablet();
  refresh();
}
