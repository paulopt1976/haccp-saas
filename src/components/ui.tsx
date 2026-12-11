import Link from "next/link";
import { fmt } from "@/lib/dates";

export function Tag({ ok, sim = "Conforme", nao = "Não conforme" }: { ok: boolean; sim?: string; nao?: string }) {
  return <span className={`tag ${ok ? "ok" : "bad"}`}>{ok ? sim : nao}</span>;
}

export function Stat({ n, label, tone }: { n: number; label: string; tone?: "ok" | "warn" | "bad" }) {
  const color = tone ? `var(--${tone})` : undefined;
  return <div className="stat"><b style={{ color }}>{n}</b><span>{label}</span></div>;
}

export function Tabs({ items, atual }: { items: { href: string; label: string }[]; atual: string }) {
  return (
    <nav className="tabs">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={i.href === atual ? "on" : ""}>{i.label}</Link>
      ))}
    </nav>
  );
}

export function Tabela<T>({ rows, cols, vazio = "Sem registos." }: {
  rows: T[]; cols: [string, (r: T) => React.ReactNode][]; vazio?: string;
}) {
  if (!rows.length) return <div className="empty">{vazio}</div>;
  return (
    <table>
      <thead><tr>{cols.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{cols.map(([h, f]) => <td key={h}>{f(r)}</td>)}</tr>)}</tbody>
    </table>
  );
}

export { fmt };
