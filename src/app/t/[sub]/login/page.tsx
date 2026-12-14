import { notFound } from "next/navigation";
import { and, asc, eq, isNotNull, isNull, or } from "drizzle-orm";
import { db, utilizadores, restaurantes } from "@/db";
import { Login } from "@/components/login";
import { LimparPaginasGuardadas } from "@/components/estado-rede";
import { LogoCompleto } from "@/components/marca";
import { clientePorSubdominio } from "@/lib/auth";
import { lerTablet } from "@/lib/session";
import { entrarComPin } from "@/lib/login-actions";

export default async function Page({ params, searchParams }: {
  params: Promise<{ sub: string }>; searchParams: Promise<{ erro?: string; email?: string }>;
}) {
  const { sub } = await params;
  const c = await clientePorSubdominio(sub);
  if (!c) notFound();
  const { erro, email } = await searchParams;
  const t = await lerTablet();
  if (!t || t.cid !== c.id || email !== undefined || erro === "1") return <Login area={sub} titulo={c.nome} erro={erro} />;

  const [r] = await db.select().from(restaurantes).where(and(eq(restaurantes.id, t.rid), eq(restaurantes.clienteId, c.id)));
  if (!r) return <Login area={sub} titulo={c.nome} erro={erro} />;
  const equipa = await db.select({ id: utilizadores.id, nome: utilizadores.nome }).from(utilizadores)
    .where(and(eq(utilizadores.clienteId, c.id), eq(utilizadores.papel, "equipa"), eq(utilizadores.ativo, true),
      isNotNull(utilizadores.pinHash), or(isNull(utilizadores.restauranteId), eq(utilizadores.restauranteId, r.id))))
    .orderBy(asc(utilizadores.nome));
  return (
    <main className="login">
      <LimparPaginasGuardadas />
      <LogoCompleto />
      <div className="card">
        <h2>{r.nome}</h2>
        {erro === "bloqueado" && <div className="alert bad">Demasiadas tentativas falhadas. Espere 15 minutos.</div>}
        {erro === "pin" && <div className="alert bad">PIN errado.</div>}
        {equipa.length === 0 ? <div className="empty">Ainda não há ninguém da equipa com PIN. O gestor define-os em Equipa.</div> : (
          <form action={entrarComPin.bind(null, sub)}>
            <label>Quem é?<select name="uid" required>{equipa.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
            <label>PIN<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{4,6}" maxLength={6} required autoComplete="off" style={{ fontSize: 24, letterSpacing: 8 }} /></label>
            <button className="btn">Entrar</button>
          </form>
        )}
        <p className="note" style={{ marginTop: 16 }}><a href="/login?email=1">Entrar com email (gestor)</a></p>
      </div>
    </main>
  );
}
