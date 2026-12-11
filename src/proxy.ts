import { NextResponse, type NextRequest } from "next/server";

const ROOT = (process.env.ROOT_DOMAIN ?? "haccp.localhost:3000").toLowerCase();

/**
 * Encaminha cada pedido para a área certa conforme o host:
 *   dominio.pt            -> /site/...
 *   admin.dominio.pt      -> /admin/...   (super admin)
 *   cliente.dominio.pt    -> /t/cliente/... (área do cliente)
 * Como o prefixo é sempre acrescentado aqui, um cliente nunca consegue
 * chegar às rotas /admin ou às de outro cliente escrevendo o caminho.
 */
export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase();
  const url = req.nextUrl.clone();

  // Pedido local do próprio VPS (curl 127.0.0.1) a pedir a lista de hosts para
  // os certificados. O nginx passa sempre o host público, por isso de fora
  // este caminho cai no prefixo do cliente e dá 404.
  const publico = host === ROOT || host.endsWith(`.${ROOT}`);
  if (!publico && url.pathname === "/api/hosts") return NextResponse.next();
  const path = url.pathname === "/" ? "" : url.pathname;

  let prefix: string;
  if (host === ROOT || host === `www.${ROOT}`) prefix = "/site";
  else if (host.endsWith(`.${ROOT}`)) {
    const sub = host.slice(0, -(ROOT.length + 1));
    if (sub.includes(".")) return new NextResponse("Não encontrado", { status: 404 });
    prefix = sub === "admin" ? "/admin" : `/t/${sub}`;
  } else {
    return new NextResponse("Domínio desconhecido", { status: 404 });
  }

  url.pathname = `${prefix}${path}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|.*\\.(?:png|jpg|svg|ico|css|js|webmanifest)$).*)"],
};
