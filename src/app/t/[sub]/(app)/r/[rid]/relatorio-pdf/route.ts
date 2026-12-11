import type { NextRequest } from "next/server";
import { exigirRestaurante } from "@/lib/auth";
import { lerPeriodo } from "@/lib/relatorios";
import { relatorioPDF } from "@/lib/pdf";

export async function GET(req: NextRequest, { params }: { params: Promise<{ sub: string; rid: string }> }) {
  const { sub, rid } = await params;
  const { cliente, r } = await exigirRestaurante(sub, rid);
  const periodo = lerPeriodo(req.nextUrl.searchParams);
  const pdf = await relatorioPDF({ cliente: cliente.nome, restaurante: r.nome, periodo, rid });
  const nome = `relatorio-haccp-${r.nome}-${periodo.de}_${periodo.ate}.pdf`.normalize("NFD").replace(/[^\w.-]+/g, "_");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${nome}"`,
      "cache-control": "no-store",
    },
  });
}
