import { desc, eq } from "drizzle-orm";
import { db, naoConformidades } from "@/db";
import { exigirRestaurante } from "@/lib/auth";
import { Tabela, fmt } from "@/components/ui";
import { FormRegisto } from "@/components/form-registo";
import { registarNC, fecharNC } from "../actions";

type P = { params: Promise<{ sub: string; rid: string }> };

export default async function NCs({ params }: P) {
  const { sub, rid } = await params;
  const { u, ativa } = await exigirRestaurante(sub, rid);
  const ncs = await db.select().from(naoConformidades).where(eq(naoConformidades.restauranteId, rid)).orderBy(desc(naoConformidades.criadoEm)).limit(300);
  const podeFechar = ativa && u.papel === "gestor";
  return (
    <>
      {ativa && (
        <div className="card">
          <h2>Registar não conformidade</h2>
          <FormRegisto acao={registarNC.bind(null, sub, rid)} rid={rid} tipo="nc" className="grid">
            <label>Origem<select name="origem"><option>Temperatura</option><option>Receção</option><option>Limpeza</option><option>Pragas</option><option>Higiene pessoal</option><option>Outra</option></select></label>
            <label style={{ gridColumn: "span 2" }}>Descrição<input name="descricao" required /></label>
            <label style={{ gridColumn: "span 2" }}>Ação corretiva imediata<input name="acaoCorretiva" /></label>
            <button className="btn">Guardar</button>
          </FormRegisto>
        </div>
      )}
      <div className="card">
        <h2>Todas</h2>
        <Tabela rows={ncs} cols={[
          ["Data", (n) => fmt(n.criadoEm)], ["Origem", (n) => n.origem], ["Descrição", (n) => n.descricao],
          ["Ação corretiva", (n) => <>{n.acaoCorretiva ?? "—"}{n.verificacao && <><br /><small className="note">Verificação: {n.verificacao}</small></>}</>],
          ["Estado", (n) => n.estado === "fechada"
            ? <><span className="tag ok">Fechada</span><br /><small className="note">{fmt(n.fechadoEm)}</small></>
            : podeFechar ? (
              <form action={fecharNC.bind(null, sub, rid, n.id)} style={{ display: "grid", gap: 6, minWidth: 200 }}>
                <input name="acaoCorretiva" defaultValue={n.acaoCorretiva ?? ""} placeholder="Ação corretiva" required />
                <input name="verificacao" placeholder="Verificação da eficácia" required />
                <button className="btn sm">Fechar</button>
              </form>
            ) : <span className="tag bad">Aberta</span>],
        ]} />
      </div>
    </>
  );
}
