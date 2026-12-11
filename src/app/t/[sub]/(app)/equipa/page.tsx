import { asc, eq } from "drizzle-orm";
import { db, utilizadores, restaurantes } from "@/db";
import { exigirGestor } from "@/lib/auth";
import { Tabela } from "@/components/ui";
import { criarUtilizador, definirAtivo, definirPin } from "./actions";

export default async function Equipa({ params }: { params: Promise<{ sub: string }> }) {
  const { sub } = await params;
  const { u: eu, cliente } = await exigirGestor(sub);
  const [us, rs] = await Promise.all([
    db.select().from(utilizadores).where(eq(utilizadores.clienteId, cliente.id)).orderBy(asc(utilizadores.nome)),
    db.select().from(restaurantes).where(eq(restaurantes.clienteId, cliente.id)).orderBy(asc(restaurantes.nome)),
  ]);
  const nomeRest = (id: string | null) => rs.find((r) => r.id === id)?.nome ?? "Todos";
  return (
    <main>
      <div className="card">
        <h2>Equipa</h2>
        <Tabela rows={us} cols={[
          ["Nome", (u) => u.nome], ["Email", (u) => u.email],
          ["Perfil", (u) => (u.papel === "gestor" ? "Gestor" : "Equipa")],
          ["Restaurante", (u) => (u.papel === "gestor" ? "Todos" : nomeRest(u.restauranteId))],
          ["PIN", (u) => u.papel !== "equipa" ? "—" : (
            <form action={definirPin.bind(null, sub, u.id)} className="row">
              <input name="pin" inputMode="numeric" pattern="[0-9]{4,6}" maxLength={6} placeholder={u.pinHash ? "••••" : "novo"} required style={{ width: 80 }} />
              <button className="btn sec sm">{u.pinHash ? "Mudar" : "Definir"}</button>
            </form>
          )],
          ["Estado", (u) => u.id === eu.id ? <span className="tag ok">Ativo</span> : (
            <form action={definirAtivo.bind(null, sub, u.id, !u.ativo)} className="row">
              <span className={`tag ${u.ativo ? "ok" : "bad"}`}>{u.ativo ? "Ativo" : "Inativo"}</span>
              <button className="btn sec sm">{u.ativo ? "Desativar" : "Reativar"}</button>
            </form>
          )],
        ]} />
      </div>
      <div className="card">
        <h2>Novo utilizador</h2>
        <form action={criarUtilizador.bind(null, sub)} className="grid">
          <label>Nome<input name="nome" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Palavra-passe inicial<input name="password" type="password" minLength={8} required /></label>
          <label>Perfil<select name="papel"><option value="equipa">Equipa</option><option value="gestor">Gestor</option></select></label>
          <label>Restaurante (equipa)<select name="restauranteId"><option value="">Todos</option>{rs.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}</select></label>
          <button className="btn">Criar</button>
        </form>
      </div>
    </main>
  );
}
