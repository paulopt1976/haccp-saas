import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, utilizadores } from "@/db";
import { exigirRestauranteAtivo } from "@/lib/auth";
import { GRAVAR, TIPOS_REGISTO, type TipoRegisto } from "@/lib/registos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ATRASO = 48 * 3600_000; // registos offline aceites com a hora original até 48 h

type Item = { id: string; tipo: string; uid?: string; quando?: string; dados: Record<string, string> };

/** Recebe os registos feitos sem rede neste dispositivo e grava-os. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ sub: string; rid: string }> }) {
  const { sub, rid } = await params;
  const { u, cliente } = await exigirRestauranteAtivo(sub, rid);
  const body = (await req.json().catch(() => null)) as { itens?: Item[] } | null;
  const itens = Array.isArray(body?.itens) ? body.itens.slice(0, 200) : [];
  const feitos: string[] = [];
  const rejeitados: { id: string; erro: string }[] = [];
  const autores = new Map<string, { id: string }>();

  for (const it of itens) {
    if (!it || typeof it.id !== "string" || !UUID.test(it.id)) continue;
    try {
      if (!TIPOS_REGISTO.includes(it.tipo as TipoRegisto)) throw new Error("Tipo de registo desconhecido.");
      // Hora real do registo, se for plausível; caso contrário, a hora de chegada.
      const t = it.quando ? Date.parse(it.quando) : NaN;
      const agora = Date.now();
      const criadoEm = Number.isFinite(t) && t <= agora + 5 * 60_000 && agora - t <= MAX_ATRASO ? new Date(t) : undefined;
      // Autor: quem estava com sessão quando registou, se for da mesma empresa e estiver ativo.
      let autor: { id: string } = u;
      if (it.uid && it.uid !== u.id && UUID.test(it.uid)) {
        if (!autores.has(it.uid)) {
          const [x] = await db.select({ id: utilizadores.id }).from(utilizadores)
            .where(and(eq(utilizadores.id, it.uid), eq(utilizadores.clienteId, cliente.id), eq(utilizadores.ativo, true)));
          autores.set(it.uid, x ?? u);
        }
        autor = autores.get(it.uid)!;
      }
      const f = new FormData();
      for (const [k, v] of Object.entries(it.dados ?? {})) if (typeof v === "string") f.set(k, v);
      await GRAVAR[it.tipo as TipoRegisto](autor, rid, f, { id: it.id, criadoEm });
      feitos.push(it.id);
    } catch (e) {
      rejeitados.push({ id: it.id, erro: e instanceof Error ? e.message : "Erro" });
    }
  }
  if (feitos.length) revalidatePath("/", "layout");
  return Response.json({ feitos, rejeitados });
}
