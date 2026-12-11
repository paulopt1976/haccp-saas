import { desc, eq } from "drizzle-orm";
import { db, registosLimpeza, tarefasLimpeza, utilizadores } from "@/db";
import { exigirRestaurante } from "@/lib/auth";
import { estadoLimpezas } from "@/lib/consultas";
import { Tabela, Tag, fmt } from "@/components/ui";
import { registarLimpeza } from "../actions";

type P = { params: Promise<{ sub: string; rid: string }> };

export default async function Limpezas({ params }: P) {
  const { sub, rid } = await params;
  const { ativa } = await exigirRestaurante(sub, rid);
  const estado = await estadoLimpezas(rid);
  const hist = await db.select({ r: registosLimpeza, area: tarefasLimpeza.area, quem: utilizadores.nome }).from(registosLimpeza)
    .innerJoin(tarefasLimpeza, eq(tarefasLimpeza.id, registosLimpeza.tarefaId))
    .leftJoin(utilizadores, eq(utilizadores.id, registosLimpeza.utilizadorId))
    .where(eq(registosLimpeza.restauranteId, rid)).orderBy(desc(registosLimpeza.criadoEm)).limit(200);
  return (
    <>
      <div className="card">
        <h2>Plano de limpeza: hoje e esta semana</h2>
        {estado.length === 0 && <div className="empty">Sem tarefas. O gestor adiciona-as em Configuração.</div>}
        {estado.map(({ t, feito }) => (
          <div className="item" key={t.id}>
            <span className="t">{t.area}<br /><small>{t.frequencia === "diaria" ? "Diária" : "Semanal"}{t.produto ? ` · ${t.produto}` : ""}</small></span>
            {feito ? <><Tag ok={feito.r.feita} sim="Feita" nao="Não feita" /><small>{fmt(feito.r.criadoEm)} · {feito.nome ?? "—"}</small></>
              : ativa && <>
                <form action={registarLimpeza.bind(null, sub, rid, t.id, true)}><button className="btn sm">Feita</button></form>
                <form action={registarLimpeza.bind(null, sub, rid, t.id, false)}><button className="btn sec sm">Não feita</button></form>
              </>}
          </div>
        ))}
      </div>
      <div className="card">
        <h2>Histórico</h2>
        <Tabela rows={hist} cols={[
          ["Data", (x) => fmt(x.r.criadoEm)], ["Área", (x) => x.area],
          ["Estado", (x) => <Tag ok={x.r.feita} sim="Feita" nao="Não feita" />], ["Resp.", (x) => x.quem ?? "—"],
        ]} />
      </div>
    </>
  );
}
