import "server-only";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import {
  db, registosTemperatura, equipamentos, utilizadores, rececoes, registosLimpeza, tarefasLimpeza, naoConformidades,
} from "@/db";
import { alias } from "drizzle-orm/pg-core";
import { inicioDoDia, hoje, fmt } from "./dates";

export type Periodo = { de: string; ate: string };
export const TIPOS = ["temperaturas", "rececoes", "limpezas", "nao-conformidades"] as const;
export type Tipo = (typeof TIPOS)[number];
export const NOMES: Record<Tipo, string> = {
  temperaturas: "Temperaturas", rececoes: "Receção de mercadorias", limpezas: "Limpezas", "nao-conformidades": "Não conformidades",
};

const dia = (s: string | null | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);

/** Período a partir de ?mes=AAAA-MM ou ?de=&ate= (inclusive). Por omissão, o mês atual. */
export function lerPeriodo(q: URLSearchParams | Record<string, string | undefined>): Periodo {
  const get = (k: string) => (q instanceof URLSearchParams ? q.get(k) : q[k]) ?? undefined;
  const mes = get("mes");
  if (mes && /^\d{4}-\d{2}$/.test(mes)) {
    const [y, m] = mes.split("-").map(Number);
    const fim = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    return { de: `${mes}-01`, ate: fim };
  }
  const h = hoje();
  return { de: dia(get("de")) ?? `${h.slice(0, 7)}-01`, ate: dia(get("ate")) ?? h };
}

function limites(p: Periodo) {
  const fim = new Date(`${p.ate}T12:00:00Z`); fim.setUTCDate(fim.getUTCDate() + 1);
  return { ini: inicioDoDia(p.de), fim: inicioDoDia(fim.toISOString().slice(0, 10)) };
}

export type Tabela = { colunas: string[]; linhas: (string | number)[][] };

export async function dados(rid: string, tipo: Tipo, p: Periodo): Promise<Tabela> {
  const { ini, fim } = limites(p);
  const quem = utilizadores;
  if (tipo === "temperaturas") {
    const rows = await db.select({ r: registosTemperatura, eq: equipamentos, quem: quem.nome }).from(registosTemperatura)
      .innerJoin(equipamentos, eq(equipamentos.id, registosTemperatura.equipamentoId))
      .leftJoin(quem, eq(quem.id, registosTemperatura.utilizadorId))
      .where(and(eq(registosTemperatura.restauranteId, rid), gte(registosTemperatura.criadoEm, ini), lt(registosTemperatura.criadoEm, fim)))
      .orderBy(asc(registosTemperatura.criadoEm));
    return {
      colunas: ["Data", "Equipamento", "Limites (°C)", "Momento", "Temperatura (°C)", "Estado", "Responsável", "Observações"],
      linhas: rows.map((x) => [fmt(x.r.criadoEm), x.eq.nome, `entre ${x.eq.tMin} e ${x.eq.tMax}`, x.r.momento, x.r.temperatura,
        x.r.conforme ? "Conforme" : "Não conforme", x.quem ?? "", x.r.observacoes ?? ""]),
    };
  }
  if (tipo === "rececoes") {
    const rows = await db.select({ r: rececoes, quem: quem.nome }).from(rececoes)
      .leftJoin(quem, eq(quem.id, rececoes.utilizadorId))
      .where(and(eq(rececoes.restauranteId, rid), gte(rececoes.criadoEm, ini), lt(rececoes.criadoEm, fim)))
      .orderBy(asc(rececoes.criadoEm));
    return {
      colunas: ["Data", "Fornecedor", "Produto", "Tipo", "Temperatura (°C)", "Lote", "Validade", "Embalagem", "Transporte", "Decisão", "Problemas", "Responsável"],
      linhas: rows.map((x) => [fmt(x.r.criadoEm), x.r.fornecedor, x.r.produto, x.r.tipo, x.r.temperatura ?? "", x.r.lote ?? "",
        x.r.validade ?? "", x.r.embalagemOk ? "Conforme" : "Não conforme", x.r.transporteOk ? "Conforme" : "Não conforme",
        x.r.decisao, x.r.problemas ?? "", x.quem ?? ""]),
    };
  }
  if (tipo === "limpezas") {
    const rows = await db.select({ r: registosLimpeza, t: tarefasLimpeza, quem: quem.nome }).from(registosLimpeza)
      .innerJoin(tarefasLimpeza, eq(tarefasLimpeza.id, registosLimpeza.tarefaId))
      .leftJoin(quem, eq(quem.id, registosLimpeza.utilizadorId))
      .where(and(eq(registosLimpeza.restauranteId, rid), gte(registosLimpeza.criadoEm, ini), lt(registosLimpeza.criadoEm, fim)))
      .orderBy(asc(registosLimpeza.criadoEm));
    return {
      colunas: ["Data", "Área", "Frequência", "Produto", "Estado", "Responsável"],
      linhas: rows.map((x) => [fmt(x.r.criadoEm), x.t.area, x.t.frequencia === "diaria" ? "Diária" : "Semanal", x.t.produto ?? "",
        x.r.feita ? "Feita" : "Não feita", x.quem ?? ""]),
    };
  }
  const criador = alias(utilizadores, "criador");
  const fechou = alias(utilizadores, "fechou");
  const rows = await db.select({ n: naoConformidades, c: criador.nome, f: fechou.nome }).from(naoConformidades)
    .leftJoin(criador, eq(criador.id, naoConformidades.criadoPor))
    .leftJoin(fechou, eq(fechou.id, naoConformidades.fechadoPor))
    .where(and(eq(naoConformidades.restauranteId, rid), gte(naoConformidades.criadoEm, ini), lt(naoConformidades.criadoEm, fim)))
    .orderBy(asc(naoConformidades.criadoEm));
  return {
    colunas: ["Data", "Origem", "Descrição", "Ação corretiva", "Verificação", "Estado", "Registada por", "Fechada por", "Fechada em"],
    linhas: rows.map((x) => [fmt(x.n.criadoEm), x.n.origem, x.n.descricao, x.n.acaoCorretiva ?? "", x.n.verificacao ?? "",
      x.n.estado === "aberta" ? "Aberta" : "Fechada", x.c ?? "", x.f ?? "", x.n.fechadoEm ? fmt(x.n.fechadoEm) : ""]),
  };
}

/** CSV para Excel em português: separador ";" e BOM UTF-8. */
export function paraCSV(t: Tabela) {
  const cel = (v: string | number) => {
    let s = typeof v === "number" ? String(v).replace(".", ",") : String(v); // decimal à portuguesa
    if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = `'${s}`; // evita fórmulas no Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "﻿" + [t.colunas, ...t.linhas].map((l) => l.map(cel).join(";")).join("\r\n") + "\r\n";
}
