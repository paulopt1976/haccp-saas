import { exigirSuperAdmin } from "@/lib/auth";
import { sair } from "@/lib/login-actions";
import { ROOT_DOMAIN } from "@/lib/config";
import { Marca } from "@/components/marca";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await exigirSuperAdmin();
  return (
    <>
      <header className="top">
        <h1><Marca sub="Super admin" /></h1>
        <span className="url">admin.{ROOT_DOMAIN}</span>
        <div className="right">{u.nome}<form action={sair}><button>Sair</button></form></div>
      </header>
      <main>{children}</main>
    </>
  );
}
