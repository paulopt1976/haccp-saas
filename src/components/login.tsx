import { entrar } from "@/lib/login-actions";

export function Login({ area, titulo, erro }: { area: string; titulo: string; erro?: boolean }) {
  return (
    <main className="login">
      <div className="card">
        <h2>{titulo}</h2>
        {erro && <div className="alert bad">Email ou palavra-passe errados.</div>}
        <form action={entrar.bind(null, area)}>
          <label>Email<input name="email" type="email" required autoComplete="username" /></label>
          <label>Palavra-passe<input name="password" type="password" required autoComplete="current-password" /></label>
          <button className="btn">Entrar</button>
        </form>
      </div>
    </main>
  );
}
