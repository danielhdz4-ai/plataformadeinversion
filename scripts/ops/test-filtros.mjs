// Prueba los filtros del feed de oportunidades contra datos reales de Supabase.
// Reproduce el pipeline de la UI: filtro → métricas → orden.
// Uso: node scripts/ops/test-filtros.mjs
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

const fresh = new Date(Date.now() - 14 * 86400000).toISOString();
const { data: rows, error } = await db
  .from("listings")
  .select("id,price,sqm,bedrooms,bathrooms,source_portal,title,scraped_at,is_opportunity,postal_code,city")
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_opportunity", true)
  .gte("price", 15000)
  .lte("price", 12000000)
  .gte("scraped_at", fresh)
  .order("scraped_at", { ascending: false })
  .limit(500);
if (error) {
  console.error("db", error.message);
  process.exit(1);
}
console.log(`candidatos frescos is_opportunity: ${rows.length}`);

const matchPrice = (p, f) => p >= (f.priceMin ?? 0) && p <= (f.priceMax ?? 999999999);
const matchBeds = (b, f) => {
  const allowed = f.allowedBedrooms ?? [];
  const plus = f.bedroomsMinPlus;
  if (allowed.length === 0 && plus == null) {
    if (typeof f.bedroomsMin === "number" && f.bedroomsMin > 0) return b == null || b >= f.bedroomsMin;
    return true;
  }
  if (b == null) return true;
  if (allowed.includes(b)) return true;
  if (plus != null && b >= plus) return true;
  return false;
};
const matchBath = (b, f) => {
  const allowed = f.allowedBathrooms ?? [];
  const plus = f.bathroomsMinPlus;
  if (!allowed.length && plus == null) return true;
  if (b == null) return true;
  if (allowed.includes(b)) return true;
  if (plus != null && b >= plus) return true;
  return false;
};
const matchSqm = (s, f) => {
  if (f.sqmMin == null && f.sqmMax == null) return true;
  if (s == null) return true;
  if (f.sqmMin != null && s < f.sqmMin) return false;
  if (f.sqmMax != null && s > f.sqmMax) return false;
  return true;
};
const pipeline = (filters) => rows.filter((r) => {
  const p = Number(r.price);
  return (
    matchPrice(p, filters) &&
    matchBeds(r.bedrooms, filters) &&
    matchBath(r.bathrooms, filters) &&
    matchSqm(r.sqm, filters) &&
    (!filters.sourcePortals?.length || filters.sourcePortals.includes(r.source_portal))
  );
});

const cases = [
  ["sin filtros", {}],
  ["precio ≤ 100k", { priceMax: 100000 }],
  ["precio 60–90k", { priceMin: 60000, priceMax: 90000 }],
  ["3 habitaciones", { allowedBedrooms: [3] }],
  ["2+ habitaciones", { bedroomsMinPlus: 2 }],
  ["4+ habitaciones", { bedroomsMinPlus: 4 }],
  ["m² ≥ 80", { sqmMin: 80 }],
  ["m² 50–90", { sqmMin: 50, sqmMax: 90 }],
  ["solo solvia", { sourcePortals: ["solvia"] }],
  ["solo hipoges", { sourcePortals: ["hipoges"] }],
  ["solvia + hipoges", { sourcePortals: ["solvia", "hipoges"] }],
  ["2 baños", { allowedBathrooms: [2] }],
  ["combinado exigente", { priceMax: 150000, bedroomsMinPlus: 2, sqmMin: 70, sourcePortals: ["solvia", "hipoges", "pisos_com"] }],
];

let bad = 0;
for (const [name, filters] of cases) {
  const out = pipeline(filters);
  const ok = out.length > 0;
  if (!ok) bad++;
  const sample = out.slice(0, 2).map((r) => `${r.city}:${r.price}€/${r.sqm}m²/${r.bedrooms}h`).join(" | ");
  console.log(`${ok ? "OK  " : "VACÍO"} ${name.padEnd(24)} → ${String(out.length).padStart(4)}  ${sample}`);
}

// Verificación de coherencia: si el filtro se aplica, ningún resultado debe incumplirlo.
const checks = [
  ["precio máx", { priceMax: 100000 }, (r) => Number(r.price) <= 100000],
  ["precio mín", { priceMin: 100000 }, (r) => Number(r.price) >= 100000],
  ["habitaciones", { allowedBedrooms: [3] }, (r) => r.bedrooms == null || r.bedrooms === 3],
  ["m² mín", { sqmMin: 90 }, (r) => r.sqm == null || Number(r.sqm) >= 90],
  ["portal", { sourcePortals: ["solvia"] }, (r) => r.source_portal === "solvia"],
];
console.log("\nCoherencia:");
for (const [name, filters, pred] of checks) {
  const out = pipeline(filters);
  const violations = out.filter((r) => !pred(r));
  console.log(`${violations.length === 0 ? "OK   " : "FALLO"} ${name.padEnd(16)} ${out.length} filas, ${violations.length} violaciones`);
  if (violations.length) bad++;
}

// Distribución por portal y por CCAA (para detectar huecos de cobertura)
const byPortal = new Map();
for (const r of rows) byPortal.set(r.source_portal, (byPortal.get(r.source_portal) ?? 0) + 1);
console.log("\nPor portal:", JSON.stringify(Object.fromEntries(byPortal)));
const cityCount = new Map();
for (const r of rows) cityCount.set(r.city, (cityCount.get(r.city) ?? 0) + 1);
console.log("Provincias distintas:", cityCount.size, "| Madrid:", cityCount.get("Madrid") ?? 0, "| Barcelona:", cityCount.get("Barcelona") ?? 0);

console.log(bad === 0 ? "\n=== TODO OK ===" : `\n=== ${bad} PROBLEMAS ===`);
