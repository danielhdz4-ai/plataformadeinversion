/**
 * Datos oficiales disponibles: INE (secciones censales), notariado y catastro.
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

const count = async (table, apply = (q) => q) => {
  const q = apply(db.from(table).select("*", { count: "exact", head: true }));
  const { count: c, error } = await q;
  return error ? `ERR: ${error.message}` : c;
};

console.log("== INE / censo ==");
for (const t of ["census_sections", "ine_census_sections", "ine_municipios", "census_districts"]) {
  console.log(t.padEnd(24), await count(t));
}
console.log("== Notariado ==");
for (const t of ["notary_prices", "notary_transactions", "notary_cp_prices", "notary_stats"]) {
  console.log(t.padEnd(24), await count(t));
}
console.log("== Catastro ==");
for (const t of ["catastro_cache", "catastro_properties", "listings_catastro"]) {
  console.log(t.padEnd(24), await count(t));
}

const { data: inv } = await db
  .from("listings")
  .select("sqm, price, thumbnail_url, source_portal, postal_code")
  .eq("status", "active")
  .eq("operation", "sale")
  .limit(50000);
const rows = inv ?? [];
const withSqm = rows.filter((r) => r.sqm);
const noPhoto = rows.filter((r) => !r.thumbnail_url);
console.log("\ntotal muestra", rows.length, "con m²", withSqm.length, "sin foto", noPhoto.length);
const byPortal = {};
for (const r of noPhoto) byPortal[r.source_portal] = (byPortal[r.source_portal] ?? 0) + 1;
console.log("sin foto por portal", JSON.stringify(byPortal));
