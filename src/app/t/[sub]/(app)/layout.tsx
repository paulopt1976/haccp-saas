import Link from "next/link";
import { exigirCliente } from "@/lib/auth";
import { sair } from "@/lib/login-actions";
import { ROOT_DOMAIN } from "@/lib/config";
import { Marca } from "@/components/marca";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ sub: string }> }) {
  const { sub } = await params;
  const { u, cliente } = await exigirCliente(sub);
  return (
    <>
      <header className="top">
        <h1><Link href="/" style={{ textDecoration: "none" }}><Marca sub={cliente.nome} /></Link></h1>
        <span className="url">{sub}.{ROOT_DOMAIN}</span>
        <div className="right">
          {u.papel === "gestor" && <Link href="/equipa">Equipa</Link>}
          {u.nome}
          <form action={sair}><button>Sair</button></form>
        </div>
      </header>
      {children}
    </>
  );
}
