import { desc, eq } from "drizzle-orm";
import { db, registosTemperatura, equipamentos, utilizadores } from "@/db";
import { exigirRestaurante } from "@/lib/auth";
import { equipamentosAtivos } from "@/lib/consultas";
import { Tabela, Tag, fmt } from "@/components/ui";
import { FormRegisto } from "@/components/form-registo";
import { registarTemperatura } from "../actions";

type P = { params: Promise<{ sub: string; rid: string }>; searchParams: Promise<{ eq?: string; m?: string }> };

export default async function Temperaturas({ params, searchParams }: P) {
  const { sub, rid } = await params;
  const { eq: eqSel, m } = await searchParams;
  const { ativa } = await exigirRestaurante(sub, rid);
  const eqs = await equipamentosAtivos(rid);
  const regs = await db.select({ r: registosTemperatura, eq: equipamentos.nome, quem: utilizadores.nome })
    .from(registosTemperatura)
    .innerJoin(equipamentos, eq(equipamentos.id, registosTemperatura.equipamentoId))
    .leftJoin(utilizadores, eq(utilizadores.id, registosTemperatura.utilizadorId))
    .where(eq(registosTemperatura.restauranteId, rid)).orderBy(desc(registosTemperatura.criadoEm)).limit(200);
  return (
    <>
      {ativa && (
        <div className="card">
          <h2>Registar temperatura de equipamento de frio</h2>
          {eqs.length === 0 ? <div className="empty">Não há equipamentos. O gestor adiciona-os em Configuração.</div> : (
            <FormRegisto acao={registarTemperatura.bind(null, sub, rid)} rid={rid} tipo="temperatura" className="grid">
              <label>Equipamento<select name="equipamentoId" defaultValue={eqSel} required>
                {eqs.map((e) => <option key={e.id} value={e.id}>{e.nome} ({e.tMin} a {e.tMax} °C)</option>)}
              </select></label>
              <label>Temperatura (°C)<input name="temperatura" inputMode="decimal" required pattern="-?\d+([.,]\d+)?" /></label>
              <label>Momento<select name="momento" defaultValue={m}><option>Abertura</option><option>Fecho</option><option>Outro</option></select></label>
              <label>Observações<input name="observacoes" /></label>
              <label style={{ gridColumn: "1 / -1" }}>Ação corretiva (preencher se estiver fora do limite)<input name="acaoCorretiva" placeholder="Ex.: porta fechada, nova medição em 30 min" /></label>
              <button className="btn">Guardar</button>
            </FormRegisto>
          )}
        </div>
      )}
      <div className="card">
        <h2>Histórico</h2>
        <Tabela rows={regs} cols={[
          ["Data", (x) => fmt(x.r.criadoEm)], ["Equipamento", (x) => x.eq], ["Momento", (x) => x.r.momento],
          ["°C", (x) => x.r.temperatura], ["Estado", (x) => <Tag ok={x.r.conforme} />], ["Resp.", (x) => x.quem ?? "—"],
          ["Obs.", (x) => x.r.observacoes ?? ""],
        ]} />
      </div>
    </>
  );
}
