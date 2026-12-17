/** Rellena public.tax_rules con ITP por CCAA (fuente: apps/web/lib/marketing/itp.ts) vía Management API. */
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

const src = readFileSync(join(root, "apps/web/lib/marketing/itp.ts"), "utf8");
const rows = [...src.matchAll(/\{\s*ccaa:\s*"([^"]+)",\s*slug:\s*"[^"]*",\s*pct:\s*([\d.]+)/g)].map((m) => ({
  ccaa: m[1],
  pct: Number(m[2]),
}));
const aliases = {
  "Región de Murcia": ["Región de Murcia", "Murcia"],
  "Principado de Asturias": ["Principado de Asturias", "Asturias"],
  "Illes Balears": ["Illes Balears", "Baleares", "Islas Baleares"],
  "Comunidad Foral de Navarra": ["Comunidad Foral de Navarra", "Navarra"],
  "Comunidad de Madrid": ["Comunidad de Madrid", "Madrid"],
  "Comunitat Valenciana": ["Comunitat Valenciana", "Comunidad Valenciana", "Valencia"],
};
const upserts = [];
for (const r of rows) {
  const names = aliases[r.ccaa] ?? [r.ccaa];
  for (const n of names) upserts.push(`('${n.replace(/'/g, "''")}', ${r.pct})`);
}
const query = `insert into public.tax_rules (ccaa, itp_pct) values ${upserts.join(", ")} on conflict (ccaa) do update set itp_pct = excluded.itp_pct`;
const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query }),
});
console.log("tax_rules upsert", res.status, (await res.text()).slice(0, 300));
const check = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: "select ccaa, itp_pct from public.tax_rules order by 1" }),
});
console.log("rows", (await check.text()).slice(0, 800));
