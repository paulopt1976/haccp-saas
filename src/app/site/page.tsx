import { ROOT_DOMAIN } from "@/lib/config";

export default function Site() {
  return (
    <main className="login">
      <div className="card">
        <h2>HACCP para restauração</h2>
        <p>Registos de temperaturas, receção de mercadorias, limpezas e não conformidades, sem papel.</p>
        <p className="note">Já é cliente? Entre pelo endereço da sua empresa: <code>empresa.{ROOT_DOMAIN}</code></p>
      </div>
    </main>
  );
}
