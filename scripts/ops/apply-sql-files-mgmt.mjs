/**
 * Aplica uno o más .sql vía Supabase Management API (SUPABASE_ACCESS_TOKEN en .env.local).
 * node scripts/ops/apply-sql-files-mgmt.mjs supabase/migrations/foo.sql ...
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(root, "apps/web/.env.local")) };
const token = env.SUPABASE_ACCESS_TOKEN?.trim();
const ref = (env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt").trim();
const files = process.argv.slice(2);

if (!token || !files.length) {
  console.error("Uso: apply-sql-files-mgmt.mjs <rutas.sql...> (requiere SUPABASE_ACCESS_TOKEN)");
  process.exit(1);
}

for (const rel of files) {
  const abs = rel.startsWith("/") || /^[a-zA-Z]:/.test(rel) ? rel : join(root, rel);
  const query = readFileSync(abs, "utf8");
  console.log(`Applying ${rel} (${query.length} bytes)…`);
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`FAIL ${rel} HTTP ${res.status}: ${text.slice(0, 500)}`);
    process.exit(1);
  }
  console.log(`OK ${rel}: ${text.slice(0, 200)}`);
}