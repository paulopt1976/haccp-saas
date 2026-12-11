import { NextResponse, type NextRequest } from "next/server";
import { ROOT_DOMAIN, ADMIN_SUBDOMAIN } from "@/lib/config";
import { clientePorSubdominio } from "@/lib/auth";

/**
 * Chamado pelo Caddy antes de pedir um certificado SSL para um host
 * (on-demand TLS). Só autoriza o domínio principal, o admin e os
 * subdomínios de clientes que existem, para ninguém gastar certificados
 * com subdomínios inventados.
 */
export async function GET(req: NextRequest) {
  const domain = (req.nextUrl.searchParams.get("domain") ?? "").toLowerCase();
  const root = ROOT_DOMAIN.split(":")[0];
  if (domain === root || domain === `www.${root}` || domain === `${ADMIN_SUBDOMAIN}.${root}`) return new NextResponse("ok");
  if (domain.endsWith(`.${root}`)) {
    const sub = domain.slice(0, -(root.length + 1));
    if (!sub.includes(".") && (await clientePorSubdominio(sub))) return new NextResponse("ok");
  }
  return new NextResponse("não", { status: 404 });
}
