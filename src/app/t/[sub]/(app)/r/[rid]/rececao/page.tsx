import { desc, eq } from "drizzle-orm";
import { db, rececoes, utilizadores } from "@/db";
import { exigirRestaurante } from "@/lib/auth";
import { Tabela, fmt } from "@/components/ui";
import { FormRegisto } from "@/components/form-registo";
import { registarRececao } from "../actions";

type P = { params: Promise<{ sub: string; rid: string }> };

export default async function Rececao({ params }: P) {
  const { sub, rid } = await params;
  const { ativa } = await exigirRestaurante(sub, rid);
  const regs = await db.select({ r: rececoes, quem: utilizadores.nome }).from(rececoes)
    .leftJoin(utilizadores, eq(utilizadores.id, rececoes.utilizadorId))
    .where(eq(rececoes.restauranteId, rid)).orderBy(desc(rececoes.criadoEm)).limit(200);
  const fornecedores = [...new Set(regs.map((x) => x.r.fornecedor))];
  return (
    <>
      {ativa && (
        <div className="card">
          <h2>Receção de mercadorias</h2>
          <p className="note">Limites: refrigerados até 5 °C; congelados até -15 °C. Fora disto, cria-se uma não conformidade.</p>
          <FormRegisto acao={registarRececao.bind(null, sub, rid)} rid={rid} tipo="rececao" className="grid">
            <label>Fornecedor<input name="fornecedor" list="forn" required /></label>
            <datalist id="forn">{fornecedores.map((f) => <option key={f} value={f} />)}</datalist>
            <label>Produto<input name="produto" required /></label>
            <label>Tipo<select name="tipo"><option value="refrigerado">Refrigerado</option><option value="congelado">Congelado</option><option value="seco">Seco / ambiente</option></select></label>
            <label>Temperatura (°C)<input name="temperatura" inputMode="decimal" pattern="-?\d+([.,]\d+)?" /></label>
            <label>Lote<input name="lote" /></label>
            <label>Validade<input name="validade" type="date" /></label>
            <label>Embalagem / rotulagem<select name="embalagem"><option value="ok">Conforme</option><option value="nok">Não conforme</option></select></label>
            <label>Higiene do transporte<select name="transporte"><option value="ok">Conforme</option><option value="nok">Não conforme</option></select></label>
            <label>Decisão<select name="decisao"><option value="aceite">Aceite</option><option value="rejeitado">Rejeitado</option><option value="condicional">Aceite c/ reserva</option></select></label>
            <button className="btn">Guardar</button>
          </FormRegisto>
        </div>
      )}
      <div className="card">
        <h2>Histórico</h2>
        <Tabela rows={regs} cols={[
          ["Data", (x) => fmt(x.r.criadoEm)], ["Fornecedor", (x) => x.r.fornecedor],
          ["Produto", (x) => <>{x.r.produto}{x.r.lote && <><br /><small className="note">Lote {x.r.lote}</small></>}</>],
          ["°C", (x) => x.r.temperatura ?? "—"], ["Validade", (x) => x.r.validade ?? "—"],
          ["Problemas", (x) => x.r.problemas ? <span className="tag bad">{x.r.problemas}</span> : <span className="tag ok">Nenhum</span>],
          ["Decisão", (x) => <span className={`tag ${x.r.decisao === "aceite" ? "ok" : x.r.decisao === "rejeitado" ? "bad" : "warn"}`}>{x.r.decisao}</span>],
          ["Resp.", (x) => x.quem ?? "—"],
        ]} />
      </div>
    </>
  );
}
