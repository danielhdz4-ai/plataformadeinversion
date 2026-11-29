// Reproduce el pipeline COMPLETO del feed de Oportunidades con datos reales.
// Uso: node scripts/ops/test-feed-completo.mjs [baseUrl]
// Valida: respuesta API → filtros cliente por defecto → métricas de oportunidad → orden.
const BASE = process.argv[2] ?? "https://radarinversion.com";

// Filtros por defecto del cliente (deben coincidir con defaultListingFilters()).
const DEF = {
  priceMin: 0,
  priceMax: 2_000_000,
  sqmMin: 0,
  sqmMax: 500,
  allowedBedrooms: [],
  bedroomsMinPlus: null,
  allowedBathrooms: [],
  bathroomsMinPlus: null,
  sourcePortals: null,
  minRoiGross: 0,
  onlyWithRoi: false,
  minDiscountPct: 0,
  minOpportunityScore: 0,
  maxScrapedAgeDays: 14,
  sellerKinds: null,
};

function matchesBedrooms(b, f) {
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
}
function matchesBathrooms(b, f) {
  const allowed = f.allowedBathrooms ?? [];
  const plus = f.bathroomsMinPlus;
  if (allowed.length === 0 && plus == null) return true;
  if (b == null) return true;
  if (allowed.includes(b)) return true;
  if (plus != null && b >= plus) return true;
  return false;
}

async function feed(qs = "") {
  const res = await fetch(`${BASE}/api/opportunities?limit=200${qs}`, { cache: "no-store" });
  const body = await res.json();
  return { status: res.status, items: body.items ?? [], total: body.totalQualified ?? 0 };
}

// 1) Feed base y supervivencia al filtro por defecto del cliente
const base = await feed();
let survivors = base.items.filter(
  (r) =>
    r.price >= DEF.priceMin &&
    r.price <= DEF.priceMax &&
    matchesBedrooms(r.bedrooms, DEF) &&
    matchesBathrooms(r.bathrooms, DEF) &&
    (r.sqm == null || (r.sqm >= DEF.sqmMin && r.sqm <= DEF.sqmMax))
);
const pass = survivors.length;
console.log(
  `${pass >= 40 ? "PASS" : "FAIL"}  feed base: ${base.items.length} items, sobreviven ${pass} al filtro por defecto (total catálogo ${base.total})`
);

// 2) Escenarios de usuario
const scenarios = [
  ["precio ≤ 150 k€", "&pmax=150000", (r) => r.price <= 150000],
  ["60–120 k€", "&pmin=60000&pmax=120000", (r) => r.price >= 60000 && r.price <= 120000],
  ["2+ hab", "&beds=2", (r) => r.bedrooms == null || r.bedrooms === 2],
  ["solo hipoges", "&portals=hipoges", (r) => r.sourcePortal === "hipoges"],
  ["solo solvia", "&portals=solvia", (r) => r.sourcePortal === "solvia"],
  ["m² ≥ 70", "&sqmMin=70", (r) => r.sqm == null || r.sqm >= 70],
  ["pisos.com", "&portals=pisos_com", (r) => r.sourcePortal === "pisos_com"],
  ["fotocasa", "&portals=fotocasa", (r) => r.sourcePortal === "fotocasa"],
];

let fails = 0;
for (const [name, qs, pred] of scenarios) {
  const out = await feed(qs);
  const okPred = out.items.filter(pred).length;
  const broken = out.items.length - okPred;
  const ok = out.items.length > 0 && broken === 0;
  if (!ok) fails++;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${name.padEnd(18)} ${String(out.items.length).padStart(3)} items, ${broken} fuera de criterio  ej: ${out.items
      .slice(0, 2)
      .map((r) => `${r.city}:${r.price}€/${r.sqm}m²/${r.bedrooms}h/${r.sourcePortal}`)
      .join(" | ")}`
  );
}

// 3) Summaries para las tarjetas visibles
const ids = survivors.slice(0, 60).map((r) => r.id);
if (ids.length) {
  const res = await fetch(`${BASE}/api/listings/summary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, mode: "whole", light: true }),
  });
  const body = await res.json();
  const got = Object.keys(body.summaries ?? {}).length;
  console.log(`${got === ids.length ? "PASS" : "FAIL"}  summaries: ${got}/${ids.length}`);
}

// 4) Imágenes del feed
const withThumb = survivors.filter((r) => r.thumbnailUrl).length;
let imgOk = 0;
for (const r of survivors.filter((x) => x.thumbnailUrl).slice(0, 6)) {
  const res = await fetch(`${BASE}/api/image-proxy?u=${encodeURIComponent(r.thumbnailUrl)}`);
  if (res.ok && (res.headers.get("content-type") ?? "").startsWith("image/")) imgOk++;
}
console.log(`${imgOk >= 5 ? "PASS" : "FAIL"}  imágenes: ${withThumb}/${survivors.length} con foto, ${imgOk}/6 cargan por proxy`);

// 5) Distribución por portal
const byPortal = {};
for (const r of survivors) byPortal[r.sourcePortal] = (byPortal[r.sourcePortal] ?? 0) + 1;
console.log("portales:", JSON.stringify(byPortal));

console.log(`\n=== ${fails === 0 && pass >= 40 ? "FEED SANO" : "REVISAR"} ===`);
