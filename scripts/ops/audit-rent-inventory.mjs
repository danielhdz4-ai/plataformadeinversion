/**
 * Cobertura del inventario de alquiler: CP, m², ciudad y reparto por portal.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  if (!process.env[line.slice(0, i).trim()]) process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const rows = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await db
    .from("listings")
    .select("id,price,sqm,postal_code,city,source_portal,source_url,title,geom")
    .eq("operation", "rent")
    .range(from, from + 999);
  if (error) throw new Error(error.message);
  if (!data?.length) break;
  rows.push(...data);
  if (data.length < 1000) break;
}

const total = rows.length;
const withCp = rows.filter((r) => /^\d{5}$/.test(r.postal_code ?? ""));
const withSqm = rows.filter((r) => r.sqm != null && Number(r.sqm) > 0);
const withBoth = withCp.filter((r) => r.sqm != null);
const byPortal = {};
for (const r of rows) {
  const k = r.source_portal;
  byPortal[k] ??= { total: 0, cp: 0, sqm: 0 };
  byPortal[k].total++;
  if (/^\d{5}$/.test(r.postal_code ?? "")) byPortal[k].cp++;
  if (r.sqm != null) byPortal[k].sqm++;
}
const byCity = {};
for (const r of rows) {
  const c = r.city ?? "(sin ciudad)";
  byCity[c] = (byCity[c] ?? 0) + 1;
}
console.log(`alquileres: ${total} | con CP: ${withCp.length} | con m²: ${withSqm.length} | con ambos: ${withBoth.length}`);
console.log("por portal:", JSON.stringify(byPortal, null, 1));
console.log(
  "top ciudades:",
  JSON.stringify(Object.entries(byCity).sort((a, b) => b[1] - a[1]).slice(0, 15))
);
console.log("ejemplo url:", rows[0]?.source_url);
