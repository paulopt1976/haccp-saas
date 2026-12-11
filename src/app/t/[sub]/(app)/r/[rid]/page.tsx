import Link from "next/link";
import { exigirRestaurante } from "@/lib/auth";
import { temperaturasEmFalta, estadoLimpezas, ncsAbertas } from "@/lib/consultas";
import { Stat, Tabela, fmt } from "@/components/ui";

type P = { params: Promise<{ sub: string; rid: string }> };

export default async function Painel({ params }: P) {
  const { sub, rid } = await params;
  await exigirRestaurante(sub, rid);
  const [{ hojeRegs, falta }, limps, ncs] = await Promise.all([temperaturasEmFalta(rid), estadoLimpezas(rid), ncsAbertas(rid)]);
  const pend = limps.filter((l) => !l.feito);
  return (
    <>
      <div className="stats">
        <Stat n={hojeRegs.length} label="temperaturas registadas hoje" />
        <Stat n={falta.length} label="medições em falta hoje" tone={falta.length ? "warn" : "ok"} />
        <Stat n={pend.length} label="limpezas pendentes" tone={pend.length ? "warn" : "ok"} />
        <Stat n={ncs.length} label="não conformidades abertas" tone={ncs.length ? "bad" : "ok"} />
      </div>
      <div className="card">
        <h2>Temperaturas em falta hoje</h2>
        {falta.length === 0 ? <div className="empty">Tudo registado.</div> : falta.map(({ e, m }) => (
          <div className="item" key={e.id + m}><span className="t">{e.nome} <small>· {m}</small></span>
            <Link className="btn sm" href={`/r/${rid}/temperaturas?eq=${e.id}&m=${m}`}>Registar</Link></div>
        ))}
      </div>
      <div className="card">
        <h2>Não conformidades abertas</h2>
        <Tabela rows={ncs} vazio="Nenhuma." cols={[
          ["Data", (n) => fmt(n.criadoEm)], ["Origem", (n) => n.origem], ["Descrição", (n) => n.descricao],
          ["", () => <Link href={`/r/${rid}/nc`}>Ver</Link>],
        ]} />
      </div>
    </>
  );
}
