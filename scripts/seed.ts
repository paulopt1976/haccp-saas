/**
 * Cria o primeiro super admin e, com --demo, um cliente de exemplo.
 *   npm run seed            (precisa de SUPERADMIN_EMAIL e SUPERADMIN_PASSWORD)
 *   npm run seed -- --demo
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import * as s from "../src/db/schema";
import { hashPassword } from "../src/lib/password";

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client, { schema: s });

async function utilizador(v: Omit<typeof s.utilizadores.$inferInsert, "passwordHash"> & { password: string }) {
  const [ja] = await db.select().from(s.utilizadores).where(eq(s.utilizadores.email, v.email));
  if (ja) return ja;
  const [u] = await db.insert(s.utilizadores).values({ ...v, passwordHash: await hashPassword(v.password) }).returning();
  return u;
}

async function main() {
  const email = process.env.SUPERADMIN_EMAIL, password = process.env.SUPERADMIN_PASSWORD;
  if (!email || !password || password.length < 12) throw new Error("Defina SUPERADMIN_EMAIL e SUPERADMIN_PASSWORD (12+ caracteres).");
  await utilizador({ email: email.toLowerCase(), nome: "Super admin", papel: "super_admin", password });
  console.log("Super admin:", email);

  if (process.argv.includes("--demo")) {
    const [ja] = await db.select().from(s.clientes).where(eq(s.clientes.subdominio, "demo"));
    if (ja) return console.log("Cliente demo já existe.");
    const [c] = await db.insert(s.clientes).values({ nome: "Restaurante Demo", subdominio: "demo", email: "gestor@demo.pt" }).returning();
    const val = new Date(); val.setFullYear(val.getFullYear() + 1);
    const [r] = await db.insert(s.restaurantes).values({ clienteId: c.id, nome: "Demo Baixa", plano: "Pro", licencaValidade: val.toISOString().slice(0, 10) }).returning();
    await db.insert(s.restaurantes).values({ clienteId: c.id, nome: "Demo Foz", licencaValidade: val.toISOString().slice(0, 10) });
    await db.insert(s.equipamentos).values([
      { restauranteId: r.id, nome: "Câmara de refrigeração", tMin: 0, tMax: 5 },
      { restauranteId: r.id, nome: "Arca congeladora", tMin: -30, tMax: -18 },
    ]);
    await db.insert(s.tarefasLimpeza).values([
      { restauranteId: r.id, area: "Bancadas de preparação", frequencia: "diaria", produto: "Detergente + desinfetante" },
      { restauranteId: r.id, area: "Câmara de refrigeração", frequencia: "semanal", produto: "Detergente + desinfetante" },
    ]);
    await utilizador({ email: "gestor@demo.pt", nome: "Gestor Demo", papel: "gestor", clienteId: c.id, password: "demo12345" });
    await utilizador({ email: "equipa@demo.pt", nome: "Ana (cozinha)", papel: "equipa", clienteId: c.id, restauranteId: r.id, password: "demo12345" });
    console.log("Cliente demo criado: gestor@demo.pt / equipa@demo.pt (palavra-passe demo12345)");
  }
}

main().then(() => client.end()).catch((e) => { console.error(e); client.end(); process.exit(1); });
