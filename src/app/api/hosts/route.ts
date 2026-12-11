import { NextResponse } from "next/server";
import { db, clientes } from "@/db";
import { ROOT_DOMAIN, ADMIN_SUBDOMAIN } from "@/lib/config";

export const dynamic = "force-dynamic";

/**
 * Lista de hosts que precisam de certificado SSL (um por linha).
 * Usado por deploy/sync-certs.sh no VPS, só pela rede local:
 * o proxy recusa este caminho em qualquer host público.
 */
export async function GET() {
  const root = ROOT_DOMAIN.split(":")[0];
  const subs = await db.select({ s: clientes.subdominio }).from(clientes);
  const hosts = [root, `www.${root}`, `${ADMIN_SUBDOMAIN}.${root}`, ...subs.map((x) => `${x.s}.${root}`)];
  return new NextResponse(hosts.join("\n") + "\n", { headers: { "content-type": "text/plain" } });
}
