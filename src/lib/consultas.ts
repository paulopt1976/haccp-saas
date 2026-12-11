import "server-only";
import { and, asc, desc, eq, gte } from "drizzle-orm";
import {
  db, equipamentos, tarefasLimpeza, registosTemperatura, registosLimpeza, naoConformidades, utilizadores,
} from "@/db";
import { hoje, inicioDoDia, inicioDaSemana } from "./dates";

export const MOMENTOS = ["Abertura", "Fecho"] as const;

export async function equipamentosAtivos(rid: string) {
  return db.select().from(equipamentos).where(and(eq(equipamentos.restauranteId, rid), eq(equipamentos.ativo, true))).orderBy(asc(equipamentos.nome));
}
export async function tarefasAtivas(rid: string) {
  return db.select().from(tarefasLimpeza).where(and(eq(tarefasLimpeza.restauranteId, rid), eq(tarefasLimpeza.ativo, true))).orderBy(asc(tarefasLimpeza.area));
}

/** Medições abertura/fecho ainda em falta hoje. */
export async function temperaturasEmFalta(rid: string) {
  const eqs = await equipamentosAtivos(rid);
  const hojeRegs = await db.select().from(registosTemperatura)
    .where(and(eq(registosTemperatura.restauranteId, rid), gte(registosTemperatura.criadoEm, inicioDoDia())));
  return { hojeRegs, falta: eqs.flatMap((e) => MOMENTOS.filter((m) => !hojeRegs.some((t) => t.equipamentoId === e.id && t.momento === m)).map((m) => ({ e, m }))) };
}

/** Estado de cada tarefa de limpeza no período atual (dia ou semana). */
export async function estadoLimpezas(rid: string) {
  const ts = await tarefasAtivas(rid);
  const desde = inicioDoDia(inicioDaSemana());
  const regs = await db.select({ r: registosLimpeza, nome: utilizadores.nome }).from(registosLimpeza)
    .leftJoin(utilizadores, eq(utilizadores.id, registosLimpeza.utilizadorId))
    .where(and(eq(registosLimpeza.restauranteId, rid), gte(registosLimpeza.criadoEm, desde)))
    .orderBy(desc(registosLimpeza.criadoEm));
  const inicioHoje = inicioDoDia(hoje());
  return ts.map((t) => {
    const ult = regs.find((x) => x.r.tarefaId === t.id && (t.frequencia === "semanal" || x.r.criadoEm >= inicioHoje));
    return { t, feito: ult ?? null };
  });
}

export async function ncsAbertas(rid: string) {
  return db.select().from(naoConformidades)
    .where(and(eq(naoConformidades.restauranteId, rid), eq(naoConformidades.estado, "aberta")))
    .orderBy(desc(naoConformidades.criadoEm));
}
