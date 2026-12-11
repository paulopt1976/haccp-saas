"use client";
/** Fila de registos feitos sem rede, guardada no próprio dispositivo (localStorage). */
export type ItemFila = { id: string; rid: string; tipo: string; uid?: string; quando: string; dados: Record<string, string> };

const K = "haccp_fila";
export const EVENTO = "haccp-fila";

export function lerFila(): ItemFila[] {
  try { return JSON.parse(localStorage.getItem(K) ?? "[]"); } catch { return []; }
}
function gravar(f: ItemFila[]) {
  localStorage.setItem(K, JSON.stringify(f));
  window.dispatchEvent(new Event(EVENTO));
}
export function juntar(rid: string, tipo: string, fd: FormData) {
  const dados: Record<string, string> = {};
  fd.forEach((v, k) => { if (typeof v === "string" && !k.startsWith("$ACTION")) dados[k] = v; });
  const uid = localStorage.getItem("haccp_utilizador") ?? undefined;
  gravar([...lerFila(), { id: crypto.randomUUID(), rid, tipo, uid, quando: new Date().toISOString(), dados }]);
}

let aEnviar = false;
/** Envia a fila. Devolve quantos ficaram gravados e os erros de validação. */
export async function sincronizar(): Promise<{ enviados: number; erros: string[] }> {
  const fila = lerFila();
  if (aEnviar || !fila.length || !navigator.onLine) return { enviados: 0, erros: [] };
  aEnviar = true;
  let enviados = 0;
  const erros: string[] = [];
  try {
    for (const rid of new Set(fila.map((i) => i.rid))) {
      const itens = fila.filter((i) => i.rid === rid);
      const res = await fetch(`/r/${rid}/sincronizar`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itens }),
      }).catch(() => null);
      // Sem sessão o servidor redireciona para o login (HTML): fica para depois.
      if (!res?.ok || !res.headers.get("content-type")?.includes("json")) continue;
      const r = (await res.json()) as { feitos: string[]; rejeitados: { id: string; erro: string }[] };
      const fora = new Set([...r.feitos, ...r.rejeitados.map((x) => x.id)]);
      enviados += r.feitos.length;
      erros.push(...r.rejeitados.map((x) => x.erro));
      gravar(lerFila().filter((i) => !fora.has(i.id)));
    }
  } finally { aEnviar = false; }
  return { enviados, erros };
}
