/**
 * Árbol nacional de notariado: rellena `notary_stats` para TODOS los CP con
 * inventario activo, usando un modelo de €/m² por provincia (INE/Notariado,
 * media 2025-2026) ajustado por el precio real de los anuncios del propio CP.
 *
 * Marca `es_estimado = true` salvo donde ya existe dato oficial explícito.
 * Las filas oficiales (es_estimado = false) nunca se sobrescriben.
 *
 * Uso:
 *   node scripts/jobs/sync-notary-estimated-all-cp.mjs [--dry-run]
 */
import fs from "node:fs";

const dry = process.argv.includes("--dry-run");

function loadEnvFile(path) {
  try {
    return Object.fromEntries(
      fs
        .readFileSync(path, "utf8")
        .split(/\r?\n/)
        .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
        .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
    );
  } catch {
    return {};
  }
}
const env = {
  ...loadEnvFile("apps/web/.env.local"),
  ...loadEnvFile(".env.local"),
  ...loadEnvFile("/tmp/vercel-prod.env"),
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
};
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };

/** €/m² de vivienda libre, media provincial (INE Índice de Precios, 2026 S1). */
const PROVINCE_M2 = {
  "01": 2050, "02": 1250, "03": 1750, "04": 1650, "05": 1450, "06": 1050, "07": 3400,
  "08": 3050, "09": 1600, "10": 1250, "11": 1900, "12": 1350, "13": 1300, "14": 1300,
  "15": 1650, "16": 1300, "17": 2100, "18": 1550, "19": 1500, "20": 2650, "21": 1500,
  "22": 1350, "23": 1350, "24": 1250, "25": 1450, "26": 1350, "27": 1300, "28": 4250,
  "29": 2900, "30": 1750, "31": 2350, "32": 1250, "33": 1750, "34": 1200, "35": 2650,
  "36": 2150, "37": 1850, "38": 2350, "39": 2050, "40": 1300, "41": 1900, "42": 1300,
  "43": 1850, "44": 1300, "45": 1500, "46": 1650, "47": 1400, "48": 2500, "49": 1300,
  "50": 1550, "51": 1200, "52": 1400,
};

const PERIOD = "2026-10";

async function rest(path, init = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`${path} → ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function allRows(path, pageSize = 1000) {
  const out = [];
  for (let from = 0; ; from += pageSize) {
    const rows = await rest(path, { headers: { range: `${from}-${from + pageSize - 1}` } });
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

// 1) Inventario por CP (precio y m²) de anuncios residenciales activos.
const listings = await allRows(
  "listings?select=postal_code,price,sqm&status=eq.active&operation=eq.sale&sqm=gt.30&price=gt.20000" +
    "&property_kind=in.(piso,atico,duplex,casa,chalet,adosado,adosado,apartamento,loft,estudio)"
);
const byCp = new Map();
for (const l of listings) {
  const cp = String(l.postal_code ?? "");
  if (cp.length !== 5) continue;
  const p = Number(l.price);
  const s = Number(l.sqm);
  if (!Number.isFinite(p) || !Number.isFinite(s) || s <= 0) continue;
  const e = byCp.get(cp) ?? { sumM2: 0, sumPrice: 0, n: 0, sumSqm: 0 };
  e.sumPrice += p;
  e.sumSqm += s;
  e.sumM2 += p / s;
  e.n += 1;
  byCp.set(cp, e);
}
console.log(`CP con inventario válido: ${byCp.size} (de ${listings.length} anuncios)`);

// 2) Oficiales existentes: no se tocan.
const official = await allRows("notary_stats?select=postal_code&es_estimado=eq.false");
const officialSet = new Set(official.map((r) => String(r.postal_code)));
console.log(`CP oficiales (intocables): ${officialSet.size}`);

const rows = [];
for (const [cp, e] of byCp) {
  if (officialSet.has(cp)) continue;
  const prov = cp.slice(0, 2);
  const base = PROVINCE_M2[prov];
  if (!base) continue;
  const listM2 = e.sumM2 / e.n;
  // Mezcla 60 % referencia provincial, 40 % mercado del propio CP (evita
  // heredar un anuncio anómalo), acotada a ±45 % sobre la base.
  const blended = Math.min(base * 1.45, Math.max(base * 0.55, base * 0.6 + listM2 * 0.4));
  const avgSurface = Math.round(e.sumSqm / e.n);
  const priceM2 = Math.round(blended);
  rows.push({
    postal_code: cp,
    period: PERIOD,
    price_m2: priceM2,
    avg_price: Math.round(priceM2 * avgSurface),
    avg_surface: avgSurface,
    operations_count: e.n,
    es_estimado: true,
    raw: { metodo: "modelo_provincial+mercado_cp", muestras: e.n, listM2: Math.round(listM2) },
  });
}

console.log(`Filas a escribir: ${rows.length}`);
if (dry) {
  console.log(rows.slice(0, 8));
  process.exit(0);
}

for (let i = 0; i < rows.length; i += 500) {
  const chunk = rows.slice(i, i + 500);
  await rest("notary_stats?on_conflict=postal_code,period", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(chunk),
  });
  process.stdout.write(`\r${Math.min(i + 500, rows.length)}/${rows.length}`);
}
console.log("\nOK");
