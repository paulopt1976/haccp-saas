"use client";
import { usePathname } from "next/navigation";
import { Tabs } from "@/components/ui";

export function NavRestaurante({ rid, nome, gestor }: { rid: string; nome: string; gestor: boolean }) {
  const path = usePathname();
  const b = `/r/${rid}`;
  const items = [
    { href: b, label: nome },
    { href: `${b}/temperaturas`, label: "Temperaturas" },
    { href: `${b}/rececao`, label: "Receção" },
    { href: `${b}/limpezas`, label: "Limpezas" },
    { href: `${b}/nc`, label: "Não conformidades" },
    { href: `${b}/relatorios`, label: "Relatórios" },
    ...(gestor ? [{ href: `${b}/config`, label: "Configuração" }] : []),
  ];
  // usePathname devolve o caminho visível (sem o prefixo /t/sub)
  const atual = items.map((i) => i.href).filter((h) => path === h || path.endsWith(h)).sort((a, b) => b.length - a.length)[0] ?? b;
  return <Tabs items={items} atual={atual} />;
}
