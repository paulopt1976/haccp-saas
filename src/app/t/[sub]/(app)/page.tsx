import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, restaurantes } from "@/db";
import { exigirCliente, licencaValida } from "@/lib/auth";

export default async function Inicio({ params }: { params: Promise<{ sub: string }> }) {
  const { sub } = await params;
  const { u, cliente } = await exigirCliente(sub);
  if (u.papel === "equipa" && u.restauranteId) redirect(`/r/${u.restauranteId}`);
  const rs = await db.select().from(restaurantes).where(eq(restaurantes.clienteId, cliente.id)).orderBy(asc(restaurantes.nome));
  if (rs.length === 1) redirect(`/r/${rs[0].id}`);
  return (
    <main>
      <div className="card">
        <h2>Escolha o restaurante</h2>
        {rs.length === 0 && <div className="empty">Ainda não há restaurantes com licença. Contacte o fornecedor do software.</div>}
        {rs.map((r) => (
          <div className="item" key={r.id}>
            <span className="t"><Link href={`/r/${r.id}`}>{r.nome}</Link></span>
            {licencaValida(r) ? <span className="tag ok">Licença ativa</span> : <span className="tag bad">Licença inativa</span>}
          </div>
        ))}
      </div>
    </main>
  );
}
