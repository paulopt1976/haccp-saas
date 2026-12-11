import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "haccp_sessao";
const DURACAO_S = 60 * 60 * 12; // 12 horas (um turno longo)

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET tem de ter pelo menos 32 caracteres");
  return s;
}
const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export type Sessao = { uid: string; exp: number };

/** O cookie não tem atributo Domain: fica preso ao subdomínio onde se fez login. */
export async function criarSessao(uid: string) {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + DURACAO_S })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: DURACAO_S,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function lerSessao(): Promise<Sessao | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Sessao;
    return s.exp > Date.now() / 1000 ? s : null;
  } catch { return null; }
}

export async function terminarSessao() {
  (await cookies()).delete(COOKIE);
}

// Tablet ativado: cookie assinado que liga este dispositivo a um restaurante.
const TABLET = "haccp_tablet";
const TABLET_S = 60 * 60 * 24 * 365;
export type Tablet = { cid: string; rid: string };

export async function ativarTablet(t: Tablet) {
  const payload = Buffer.from(JSON.stringify(t)).toString("base64url");
  (await cookies()).set(TABLET, `${payload}.${sign("tablet:" + payload)}`, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: TABLET_S,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function lerTablet(): Promise<Tablet | null> {
  const raw = (await cookies()).get(TABLET)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign("tablet:" + payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()) as Tablet; } catch { return null; }
}

export async function desativarTablet() {
  (await cookies()).delete(TABLET);
}
