import { notFound } from "next/navigation";
import { exigirRestaurante } from "@/lib/auth";
import { equipamentosAtivos, tarefasAtivas } from "@/lib/consultas";
import { Tabela } from "@/components/ui";
import { criarEquipamento, desativarEquipamento, criarTarefa, desativarTarefa } from "../actions";

type P = { params: Promise<{ sub: string; rid: string }> };

export default async function Config({ params }: P) {
  const { sub, rid } = await params;
  const { u } = await exigirRestaurante(sub, rid);
  if (u.papel !== "gestor") notFound();
  const [eqs, ts] = await Promise.all([equipamentosAtivos(rid), tarefasAtivas(rid)]);
  return (
    <>
      <div className="card">
        <h2>Equipamentos de frio</h2>
        <Tabela rows={eqs} vazio="Sem equipamentos." cols={[
          ["Equipamento", (e) => e.nome], ["Limites", (e) => `${e.tMin} a ${e.tMax} °C`],
          ["", (e) => <form action={desativarEquipamento.bind(null, sub, rid, e.id)}><button className="btn sec sm">Remover</button></form>],
        ]} />
        <form action={criarEquipamento.bind(null, sub, rid)} className="grid" style={{ marginTop: 12 }}>
          <label>Nome<input name="nome" required placeholder="Ex.: Câmara de peixe" /></label>
          <label>Mín. (°C)<input name="tMin" inputMode="decimal" required defaultValue="0" /></label>
          <label>Máx. (°C)<input name="tMax" inputMode="decimal" required defaultValue="5" /></label>
          <button className="btn sec">Adicionar</button>
        </form>
        <p className="note">Sugestão: refrigeração 0 a 5 °C; congelação -30 a -18 °C.</p>
      </div>
      <div className="card">
        <h2>Tarefas de limpeza</h2>
        <Tabela rows={ts} vazio="Sem tarefas." cols={[
          ["Área", (t) => t.area], ["Frequência", (t) => t.frequencia === "diaria" ? "Diária" : "Semanal"], ["Produto", (t) => t.produto ?? ""],
          ["", (t) => <form action={desativarTarefa.bind(null, sub, rid, t.id)}><button className="btn sec sm">Remover</button></form>],
        ]} />
        <form action={criarTarefa.bind(null, sub, rid)} className="grid" style={{ marginTop: 12 }}>
          <label>Área / equipamento<input name="area" required /></label>
          <label>Frequência<select name="frequencia"><option value="diaria">Diária</option><option value="semanal">Semanal</option></select></label>
          <label>Produto / método<input name="produto" /></label>
          <button className="btn sec">Adicionar</button>
        </form>
      </div>
    </>
  );
}
