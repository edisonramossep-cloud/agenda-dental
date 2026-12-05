// Aplica db/schema.sql. Se ejecuta antes de cada build (también en Vercel).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_POSTGRES_URL;
if (!url) {
  console.warn("[migrate] Sin DATABASE_URL: se omite la migración.");
  process.exit(0);
}

const sql = readFileSync(fileURLToPath(new URL("../db/schema.sql", import.meta.url)), "utf8");
const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  await client.query(sql);
  console.log("[migrate] Esquema aplicado correctamente.");
} catch (err) {
  console.error("[migrate] Error aplicando el esquema:", err);
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
