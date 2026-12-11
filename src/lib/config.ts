/**
 * Domínio principal do SaaS. Ainda não está decidido, por isso vem de uma
 * variável de ambiente: muda-se sem alterar código.
 *   ROOT_DOMAIN=haccp.localhost:3000  (desenvolvimento)
 *   ROOT_DOMAIN=exemplo.pt            (produção)
 */
export const ROOT_DOMAIN = (process.env.ROOT_DOMAIN ?? "haccp.localhost:3000").toLowerCase();
export const ADMIN_SUBDOMAIN = "admin";
/** Subdomínios que um cliente não pode usar. */
export const RESERVED = new Set([ADMIN_SUBDOMAIN, "www", "api", "app", "mail", "static"]);
export const SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/;
export const TZ = "Europe/Lisbon";

export function siteUrl(sub?: string, path = "/") {
  const proto = ROOT_DOMAIN.includes("localhost") ? "http" : "https";
  return `${proto}://${sub ? `${sub}.` : ""}${ROOT_DOMAIN}${path}`;
}
