/**
 * Aplica un fichero .sql a Supabase remoto por conexión directa Postgres.
 * Requiere DATABASE_URL (=postgres connection string con contraseña) en el entorno
 * o en .env.local / .env.production.local.
 *
 * Uso:
 *   node --env-file=.env.local scripts/ops/db-apply-postgres.mjs supabase/migrations/xxx.sql
 */
import { readFileSync, existsSync } from "node:fs";
import postgres from "postgres";

const file = process.argv[2];
if (!file) {
  console.error("Uso: db-apply-postgres.mjs <ruta.sql>");
  process.exit(1);
}

function readEnv(path) {
  if (!existsSync(path)) return {};
  return readFileSync(path, "utf8")
    .split(/\r?\n/)
    .reduce((a, l) => {
      const i = l.indexOf("=");
      if (i > 0) a[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^['"]|['"]$/g, "");
      return a;
    }, {});
}

const env = {
  ...readEnv(".env.production.local"),
  ...readEnv(".env.local"),
  ...process.env,
};

let url = env.DATABASE_URL || env.SUPABASE_DB_URL || env.POSTGRES_URL;
if (!url) {
  const ref =
    env.SUPABASE_PROJECT_REF ||
    (env.NEXT_PUBLIC_SUPABASE_URL ?? "").match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  const pw = env.SUPABASE_DB_PASSWORD;
  if (!ref || !pw) {
    console.error(
      "Falta DATABASE_URL (o SUPABASE_PROJECT_REF + SUPABASE_DB_PASSWORD). " +
        "Añade la cadena de conexión de Supabase → Project Settings → Database."
    );
    process.exit(2);
  }
  url = `postgresql://postgres.${ref}:${encodeURIComponent(pw)}@aws-0-eu-west-1.pooler.supabase.com:5432/postgres`;
}

const sql = postgres(url, { ssl: "require", max: 1, idle_timeout: 5 });
const body = readFileSync(file, "utf8");

try {
  const t0 = Date.now();
  await sql.unsafe(body);
  console.log(`OK ${file} (${Date.now() - t0} ms)`);
} finally {
  await sql.end({ timeout: 5 });
}
