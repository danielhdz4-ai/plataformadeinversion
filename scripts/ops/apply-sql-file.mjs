import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const file = process.argv[2];
if (!file) {
  console.error("Uso: node scripts/ops/apply-sql-file.mjs <path.sql>");
  process.exit(2);
}
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const env = {};
function loadEnvFile(rel) {
  try {
    for (const line of readFileSync(join(root, rel), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
}
loadEnvFile(".env.local");
loadEnvFile("apps/web/.env.local");
const sql = readFileSync(file, "utf8");
const ref = env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt";
const token = env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("Falta SUPABASE_ACCESS_TOKEN");
  process.exit(1);
}
const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: sql }),
});
const text = await res.text();
console.log(res.status, text.slice(0, 2000));