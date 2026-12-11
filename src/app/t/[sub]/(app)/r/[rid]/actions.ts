"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, equipamentos, tarefasLimpeza, naoConformidades } from "@/db";
import { exigirRestaurante, exigirRestauranteAtivo } from "@/lib/auth";
import { obrigatorio, txt, num } from "@/lib/forms";
import { gravarTemperatura, gravarRececao, gravarLimpeza, gravarNC } from "@/lib/registos";
import { ativarTablet, desativarTablet } from "@/lib/session";

const refresh = () => revalidatePath("/", "layout");

// Registos da cozinha: a lógica está em lib/registos (partilhada com a sincronização offline).
export async function registarTemperatura(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  await gravarTemperatura(u, rid, form);
  refresh();
}

export async function registarRececao(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  await gravarRececao(u, rid, form);
  refresh();
}

export async function registarLimpeza(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  await gravarLimpeza(u, rid, form);
  refresh();
}

export async function registarNC(sub: string, rid: string, form: FormData) {
  const { u } = await exigirRestauranteAtivo(sub, rid);
  await gravarNC(u, rid, form);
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
