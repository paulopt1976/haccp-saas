import { notFound } from "next/navigation";
import { Login } from "@/components/login";
import { clientePorSubdominio } from "@/lib/auth";

export default async function Page({ params, searchParams }: {
  params: Promise<{ sub: string }>; searchParams: Promise<{ erro?: string }>;
}) {
  const { sub } = await params;
  const c = await clientePorSubdominio(sub);
  if (!c) notFound();
  const { erro } = await searchParams;
  return <Login area={sub} titulo={c.nome} erro={!!erro} />;
}
