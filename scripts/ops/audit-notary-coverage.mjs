/**
 * Cobertura de inventario por CP: cuántos anuncios caen en un CP que TIENE datos
 * notariales vs. los que no. Decision para priorizar la importacion de notariado.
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

const all = [];
for (let from = 0; ; from += 1000) {
  const { data } = await db
    .from("listings")
    .select("postal_code,source_portal")
    .eq("status", "active")
    .eq("operation", "sale")
    .range(from, from + 999);
  if (!data?.length) break;
  all.push(...data);
  if (data.length < 1000) break;
}
const { data: ns } = await db.from("notary_stats").select("postal_code").limit(5000);
const withNotary = new Set((ns ?? []).map((r) => r.postal_code));

const byCp = new Map();
for (const r of all) byCp.set(r.postal_code, (byCp.get(r.postal_code) ?? 0) + 1);
const sorted = [...byCp.entries()].sort((a, b) => b[1] - a[1]);
const top = sorted.slice(0, 40);
const covered = top.filter(([cp]) => cp && withNotary.has(cp));
const coveredN = covered.reduce((s, [, n]) => s + n, 0);
const topN = top.reduce((s, [, n]) => s + n, 0);

console.log("anuncios venta activos:", all.length, "| CPs distintos:", sorted.length);
console.log("CPs con notariado:", withNotary.size);
console.log(
  `top-40 CPs cubren ${topN} anuncios (${((topN / all.length) * 100).toFixed(1)}%) y de ellos con notariado: ${coveredN} (${((coveredN / topN) * 100).toFixed(1)}%)`
);
console.log("\ntop 25 CPs (anuncios | notariado | ciudad):");
const { data: cities } = await db.from("listings").select("postal_code,city").in("postal_code", sorted.slice(0, 25).map(([cp]) => cp)).limit(5000);
const cityOf = new Map();
for (const c of cities ?? []) if (c.postal_code && !cityOf.has(c.postal_code)) cityOf.set(c.postal_code, c.city);
for (const [cp, n] of sorted.slice(0, 25)) {
  console.log(`${cp}  ${String(n).padStart(4)}  ${withNotary.has(cp) ? "SI" : " no"}  ${cityOf.get(cp) ?? ""}`);
}
