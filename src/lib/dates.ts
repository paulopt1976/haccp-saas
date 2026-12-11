import { TZ } from "./config";

/** Data de hoje (YYYY-MM-DD) no fuso de Lisboa. */
export function hoje(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

function offsetMinutos(d: Date) {
  const n = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = n.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
}

/** Início do dia em Lisboa, como instante (Date). */
export function inicioDoDia(dia = hoje()) {
  const utc = new Date(`${dia}T00:00:00Z`);
  return new Date(utc.getTime() - offsetMinutos(utc) * 60_000);
}

/** Segunda-feira da semana atual (YYYY-MM-DD). */
export function inicioDaSemana(dia = hoje()) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function fmt(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }).format(new Date(d));
}
