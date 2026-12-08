// Aplica migraciones y, si la base está vacía, carga los datos de la demo.
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { seedDemo } from "../src/db/seed";

async function main() {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) {
    console.log("Sin DATABASE_URL: salteo migraciones.");
    return;
  }
  const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  const force = process.argv.includes("--reset");
  const [{ count }] = await db.execute<{ count: number }>(sql`select count(*)::int as count from users`);
  if (force || count === 0) {
    const r = await seedDemo(db);
    console.log("Datos de demo cargados:", r);
  } else {
    console.log("Migraciones al día. Base con datos, no se recarga.");
  }
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
