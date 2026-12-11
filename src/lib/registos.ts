import "server-only";
import { and, eq } from "drizzle-orm";
import {
  db, equipamentos, tarefasLimpeza, registosTemperatura, rececoes, registosLimpeza, naoConformidades,
} from "@/db";
import { obrigatorio, txt, num, dataISO } from "./forms";
import { hoje } from "./dates";

/**
 * Lógica dos registos da cozinha, partilhada pelas server actions (online)
 * e pela sincronização dos registos feitos sem rede (offline).
 * `id` vem do dispositivo e torna o envio idempotente; `criadoEm` é a hora real do registo.
 */
export type Opcoes = { id?: string; criadoEm?: Date };
type Autor = { id: string };

/** Limites na receção (suposição a validar com o plano HACCP de cada cliente). */
const LIMITE_RECECAO = { refrigerado: 5, congelado: -15 } as const;

export const TIPOS_REGISTO = ["temperatura", "rececao", "limpeza", "nc"] as const;
export type TipoRegisto = (typeof TIPOS_REGISTO)[number];

export async function gravarTemperatura(u: Autor, rid: string, form: FormData, o: Opcoes = {}) {
  const eqId = obrigatorio(form, "equipamentoId");
  const [e] = await db.select().from(equipamentos).where(and(eq(equipamentos.id, eqId), eq(equipamentos.restauranteId, rid)));
  if (!e) throw new Error("Equipamento desconhecido.");
  const t = num(form, "temperatura");
  if (t === null) throw new Error("Indique a temperatura.");
  const conforme = t >= e.tMin && t <= e.tMax;
  await db.transaction(async (tx) => {
    const novo = await tx.insert(registosTemperatura).values({
      id: o.id, criadoEm: o.criadoEm,
      restauranteId: rid, equipamentoId: e.id, temperatura: t, momento: txt(form, "momento") || "Outro",
      conforme, observacoes: txt(form, "observacoes") || null, utilizadorId: u.id,
    }).onConflictDoNothing().returning({ id: registosTemperatura.id });
    if (novo.length && !conforme) await tx.insert(naoConformidades).values({
      restauranteId: rid, origem: "Temperatura", criadoPor: u.id, criadoEm: o.criadoEm,
      descricao: `${e.nome}: ${t} °C (limite ${e.tMin} a ${e.tMax} °C)`,
      acaoCorretiva: txt(form, "acaoCorretiva") || null,
    });
  });
}

export async function gravarRececao(u: Autor, rid: string, form: FormData, o: Opcoes = {}) {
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
    const novo = await tx.insert(rececoes).values({
      id: o.id, criadoEm: o.criadoEm,
      restauranteId: rid, fornecedor, produto, tipo, temperatura: t, lote: txt(form, "lote") || null, validade,
      embalagemOk, transporteOk, decisao, problemas: prob.join("; ") || null, utilizadorId: u.id,
    }).onConflictDoNothing().returning({ id: rececoes.id });
    if (novo.length && (prob.length || decisao !== "aceite")) await tx.insert(naoConformidades).values({
      restauranteId: rid, origem: "Receção", criadoPor: u.id, criadoEm: o.criadoEm,
      descricao: `${fornecedor} · ${produto}: ${prob.join("; ") || `decisão: ${decisao}`}`,
      acaoCorretiva: decisao === "rejeitado" ? "Produto devolvido ao fornecedor" : null,
    });
  });
}

export async function gravarLimpeza(u: Autor, rid: string, form: FormData, o: Opcoes = {}) {
  const tarefaId = obrigatorio(form, "tarefaId");
  const feita = txt(form, "feita") !== "0";
  const [t] = await db.select().from(tarefasLimpeza).where(and(eq(tarefasLimpeza.id, tarefaId), eq(tarefasLimpeza.restauranteId, rid)));
  if (!t) throw new Error("Tarefa desconhecida.");
  await db.transaction(async (tx) => {
    const novo = await tx.insert(registosLimpeza).values({ id: o.id, criadoEm: o.criadoEm, restauranteId: rid, tarefaId, feita, utilizadorId: u.id })
      .onConflictDoNothing().returning({ id: registosLimpeza.id });
    if (novo.length && !feita) await tx.insert(naoConformidades).values({
      restauranteId: rid, origem: "Limpeza", criadoPor: u.id, criadoEm: o.criadoEm, descricao: `Limpeza não realizada: ${t.area}`,
    });
  });
}

export async function gravarNC(u: Autor, rid: string, form: FormData, o: Opcoes = {}) {
  await db.insert(naoConformidades).values({
    id: o.id, criadoEm: o.criadoEm,
    restauranteId: rid, origem: obrigatorio(form, "origem"), descricao: obrigatorio(form, "descricao", 1000),
    acaoCorretiva: txt(form, "acaoCorretiva", 1000) || null, criadoPor: u.id,
  }).onConflictDoNothing();
}

export const GRAVAR: Record<TipoRegisto, (u: Autor, rid: string, f: FormData, o?: Opcoes) => Promise<void>> = {
  temperatura: gravarTemperatura, rececao: gravarRececao, limpeza: gravarLimpeza, nc: gravarNC,
};
