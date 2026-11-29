/**
 * Empuja un fichero .sql al endpoint /api/ops/sql de la propia app (protegido
 * con CRON_SECRET). Sirve para aplicar migraciones sin token de Supabase.
 *
 * Uso:
 *   node scripts/ops/db-apply-remote.mjs supabase/migrations/xxx.sql [url]
 */
import { readFileSync, existsSync } from "node:fs";

const file = process.argv[2];
const base = (process.argv[3] || "https://radarinversion.com").replace(/\/$/, "");
if (!file) {
  console.error("Uso: db-apply-remote.mjs <ruta.sql> [https://dominio]");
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

const env = { ...readEnv(".env.production.local"), ...readEnv(".env.local"), ...process.env };
const secret = env.CRON_SECRET;
if (!secret) {
  console.error("Falta CRON_SECRET");
  process.exit(2);
}

const sql = readFileSync(file, "utf8");
const res = await fetch(`${base}/api/ops/sql`, {
  method: "POST",
  headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
  body: JSON.stringify({ sql }),
});
const text = await res.text();
console.log(res.status, text.slice(0, 800));
process.exit(res.ok ? 0 : 1);
