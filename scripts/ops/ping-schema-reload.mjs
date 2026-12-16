/** Notifica a PostgREST que recargue el schema cache (tras crear funciones nuevas). */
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
  } catch {}
  return out;
}
const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(root, "apps/web/.env.local")) };
const token = env.SUPABASE_ACCESS_TOKEN?.trim();
const ref = (env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt").trim();
if (!token) {
  console.error("Falta SUPABASE_ACCESS_TOKEN");
  process.exit(1);
}
const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: "select pg_notify('pgrst', 'reload schema');" }),
});
const text = await res.text();
console.log(res.status, text.slice(0, 200));
