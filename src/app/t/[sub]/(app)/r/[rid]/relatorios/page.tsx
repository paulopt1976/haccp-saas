import { exigirRestaurante } from "@/lib/auth";
import { TIPOS, NOMES, lerPeriodo } from "@/lib/relatorios";

type P = { params: Promise<{ sub: string; rid: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function Relatorios({ params, searchParams }: P) {
  const { sub, rid } = await params;
  await exigirRestaurante(sub, rid);
  const p = lerPeriodo(await searchParams);
  const q = `de=${p.de}&ate=${p.ate}`;
  return (
    <>
      <div className="card">
        <h2>Período</h2>
        <form className="grid">
          <label>De<input type="date" name="de" defaultValue={p.de} /></label>
          <label>Até<input type="date" name="ate" defaultValue={p.ate} /></label>
          <button className="btn sec">Aplicar</button>
        </form>
      </div>
      <div className="card">
        <h2>Exportar para Excel (CSV)</h2>
        {TIPOS.map((t) => (
          <div className="item" key={t}>
            <span className="t">{NOMES[t]}<br /><small>{p.de} a {p.ate}</small></span>
            <a className="btn sec sm" href={`/r/${rid}/exportar/${t}?${q}`}>Descarregar CSV</a>
          </div>
        ))}
      </div>
    </>
  );
}
