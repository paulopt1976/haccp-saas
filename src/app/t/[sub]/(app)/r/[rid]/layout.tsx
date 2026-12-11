import { exigirRestaurante } from "@/lib/auth";
import { NavRestaurante } from "./nav";
import { EstadoRede } from "@/components/estado-rede";

export default async function Layout({ children, params }: {
  children: React.ReactNode; params: Promise<{ sub: string; rid: string }>;
}) {
  const { sub, rid } = await params;
  const { u, r, ativa } = await exigirRestaurante(sub, rid);
  return (
    <>
      <NavRestaurante rid={rid} nome={r.nome} gestor={u.papel === "gestor"} />
      <main>
        <EstadoRede uid={u.id} rid={rid} />
        {!ativa && (
          <div className="alert bad">
            A licença deste restaurante está {r.licencaEstado === "suspensa" ? "suspensa" : `expirada desde ${r.licencaValidade}`}.
            Os registos antigos continuam visíveis, mas não é possível criar novos.
          </div>
        )}
        {children}
      </main>
    </>
  );
}
