import { LimparPaginasGuardadas } from "./estado-rede";
import { entrar } from "@/lib/login-actions";
import { LogoCompleto } from "./marca";

export function Login({ area, titulo, erro }: { area: string; titulo: string; erro?: string }) {
  return (
    <main className="login">
      <LimparPaginasGuardadas />
      <LogoCompleto />
      <div className="card">
        <h2>{titulo}</h2>
        {erro === "bloqueado"
          ? <div className="alert bad">Demasiadas tentativas falhadas. Espere 15 minutos e tente de novo.</div>
          : erro && <div className="alert bad">Email ou palavra-passe errados.</div>}
        <form action={entrar.bind(null, area)}>
          <label>Email<input name="email" type="email" required autoComplete="username" /></label>
          <label>Palavra-passe<input name="password" type="password" required autoComplete="current-password" /></label>
          <button className="btn">Entrar</button>
        </form>
      </div>
    </main>
  );
}
