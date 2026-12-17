import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const env = {};
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(root, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
const ref = env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt";
const token = env.SUPABASE_ACCESS_TOKEN;
const sqlFile = join(root, "supabase/migrations/20251217104500_feed_showcase_v8_navegable_full.sql");
const sql = readFileSync(sqlFile, "utf8");

async function run(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  return { status: res.status, text: await res.text() };
}

const r = await run(sql);
console.log("apply status", r.status, r.text.slice(0, 400));
if (r.status >= 300) process.exit(1);
const ex = await run("select public.refresh_feed_showcase() as n");
console.log("refresh", ex.status, ex.text.slice(0, 200));
