import { asc, desc } from "drizzle-orm";
import { db, clientes, restaurantes, pedidosAdesao } from "@/db";
import { licencaValida } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { Stat, Tabela } from "@/components/ui";
import { criarCliente, criarRestaurante, definirEstado, renovar, marcarPedido } from "./actions";
import { fmt } from "@/lib/dates";
import { hoje } from "@/lib/dates";

export default async function Admin() {
  const cs = await db.select().from(clientes).orderBy(asc(clientes.nome));
  const rs = await db.select().from(restaurantes).orderBy(asc(restaurantes.nome));
  const ativas = rs.filter(licencaValida).length;
  const pedidos = await db.select().from(pedidosAdesao).orderBy(asc(pedidosAdesao.tratado), desc(pedidosAdesao.criadoEm)).limit(100);
  const novos = pedidos.filter((p) => !p.tratado).length;

  return (
    <>
      <div className="stats">
        <Stat n={cs.length} label="clientes" />
        <Stat n={rs.length} label="licenças (restaurantes)" />
        <Stat n={ativas} label="ativas" tone="ok" />
        <Stat n={rs.length - ativas} label="suspensas ou expiradas" tone={rs.length - ativas ? "bad" : "ok"} />
      </div>

      <div className="card">
        <h2>Pedidos de adesão do site {novos > 0 && <span className="tag warn">{novos} por tratar</span>}</h2>
        <Tabela rows={pedidos} vazio="Ainda não há pedidos." cols={[
          ["Data", (p) => fmt(p.criadoEm)],
          ["Plano", (p) => p.plano],
          ["Contacto", (p) => <>{p.nome} · {p.empresa}<br /><small className="note">{p.email}{p.telefone ? ` · ${p.telefone}` : ""}</small></>],
          ["Rest.", (p) => p.restaurantes ?? "—"],
          ["Mensagem", (p) => p.mensagem ?? ""],
          ["Estado", (p) => (
            <form action={marcarPedido.bind(null, p.id, !p.tratado)}>
              <button className={`btn sm${p.tratado ? " sec" : ""}`}>{p.tratado ? "Reabrir" : "Marcar tratado"}</button>
            </form>
          )],
        ]} />
      </div>

      <div className="card">
        <h2>Clientes e licenças</h2>
        {cs.length === 0 && <div className="empty">Ainda não há clientes.</div>}
        {cs.map((c) => (
          <div key={c.id} style={{ marginBottom: 20 }}>
            <div className="row">
              <b style={{ flex: 1 }}>{c.nome}</b>
              <a href={siteUrl(c.subdominio)}><code>{siteUrl(c.subdominio)}</code></a>
            </div>
            <div className="note">NIF {c.nif ?? "—"} · {c.email ?? "sem email"}</div>
            <Tabela
              rows={rs.filter((r) => r.clienteId === c.id)}
              vazio="Sem restaurantes."
              cols={[
                ["Restaurante", (r) => r.nome],
                ["Plano", (r) => r.plano],
                ["Válida até", (r) => r.licencaValidade],
                ["Estado", (r) => r.licencaEstado !== "ativa"
                  ? <span className="tag bad">Suspensa</span>
                  : r.licencaValidade < hoje() ? <span className="tag bad">Expirada</span> : <span className="tag ok">Ativa</span>],
                ["", (r) => (
                  <div className="row">
                    <form action={renovar.bind(null, r.id)}><button className="btn sec sm">Renovar 1 ano</button></form>
                    {r.licencaEstado === "ativa"
                      ? <form action={definirEstado.bind(null, r.id, "suspensa")}><button className="btn sec sm">Suspender</button></form>
                      : <form action={definirEstado.bind(null, r.id, "ativa")}><button className="btn sm">Reativar</button></form>}
                  </div>
                )],
              ]}
            />
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Novo cliente</h2>
        <form action={criarCliente} className="grid">
          <label>Nome do cliente<input name="nome" required /></label>
          <label>Subdomínio<input name="subdominio" required pattern="[a-z0-9-]+" placeholder="sabores" /></label>
          <label>NIF<input name="nif" /></label>
          <label>Nome do gestor<input name="gestorNome" /></label>
          <label>Email do gestor<input name="gestorEmail" type="email" required /></label>
          <label>Palavra-passe inicial<input name="gestorPassword" type="password" minLength={8} required /></label>
          <button className="btn">Criar cliente</button>
        </form>
      </div>

      <div className="card">
        <h2>Nova licença de restaurante</h2>
        <form action={criarRestaurante} className="grid">
          <label>Cliente<select name="clienteId" required>{cs.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
          <label>Nome do restaurante<input name="nome" required /></label>
          <label>Plano<select name="plano"><option>Essencial</option><option>Grupo</option><option>Ilimitado</option></select></label>
          <label>Válida até<input name="validade" type="date" required /></label>
          <button className="btn">Emitir licença</button>
        </form>
      </div>
    </>
  );
}
