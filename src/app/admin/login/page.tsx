import { Login } from "@/components/login";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return <Login area="admin" titulo="Super admin" erro={!!erro} />;
}
