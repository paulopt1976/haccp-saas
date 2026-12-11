import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { exigirRestaurante } from "@/lib/auth";
import { TIPOS, type Tipo, dados, lerPeriodo, paraCSV } from "@/lib/relatorios";

export async function GET(req: NextRequest, { params }: { params: Promise<{ sub: string; rid: string; tipo: string }> }) {
  const { sub, rid, tipo } = await params;
  if (!TIPOS.includes(tipo as Tipo)) notFound();
  const { r } = await exigirRestaurante(sub, rid);
  const p = lerPeriodo(req.nextUrl.searchParams);
  const csv = paraCSV(await dados(rid, tipo as Tipo, p));
  const nome = `${r.nome}-${tipo}-${p.de}_${p.ate}.csv`.normalize("NFD").replace(/[^\w.-]+/g, "_");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${nome}"`,
      "cache-control": "no-store",
    },
  });
}
