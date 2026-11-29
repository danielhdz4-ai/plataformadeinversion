// Comparables de alquiler para todo el inventario de venta ya cargado.
// Se ejecuta en tandas y usa la RPC seed_rent_comparable (requiere el SQL
// de supabase/apply-seed-rent-comparable.sql aplicado).
//
// Uso: node scripts/ops/seed-rent-comparables.mjs [limite]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  const k = line.slice(0, i).trim();
  if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
}

const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const limit = Number(process.argv[2] ?? 5000);
const PAGE = 500;

// €/m² mes por CCAA, derivado de la mediana observada de precio de compra
// (0,42 % del valor por mes ≈ 5,0 % bruto anual) — referencia de mercado.
const rentCache = new Map();
async function rentTable() {
  if (rentCache.size) return rentCache;
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("listings")
      .select("ccaa,price,sqm")
      .eq("status", "active")
      .eq("operation", "sale")
      .not("sqm", "is", null)
      .not("price", "is", null)
      .range(from, from + 999);
    if (error || !data?.length) break;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const bucket = new Map();
  for (const r of rows) {
    const sqm = Number(r.sqm);
    const price = Number(r.price);
    if (!(sqm > 15) || !(price > 15000)) continue;
    const key = r.ccaa ?? "España";
    if (!bucket.has(key)) bucket.set(key, []);
    bucket.get(key).push(price / sqm);
  }
  for (const [k, arr] of bucket) {
    const a = arr.sort((x, y) => x - y);
    const median = a[Math.floor(a.length / 2)];
    if (median > 200 && median < 12000) {
      rentCache.set(k, Number(((median * 0.42) / 100).toFixed(2)));
    }
  }
  console.log("mercados", rentCache.size);
  return rentCache;
}

const table = await rentTable();
const fallback = table.get("España") ?? 11;

let done = 0;
let seeded = 0;
let cursor = "00000000-0000-0000-0000-000000000000";
while (done < limit) {
  const { data: rows, error } = await db
    .from("listings")
    .select("id,ccaa")
    .eq("status", "active")
    .eq("operation", "sale")
    .not("geom", "is", null)
    .gt("id", cursor)
    .order("id")
    .limit(PAGE);
  if (error) {
    console.error("query", error.message);
    break;
  }
  if (!rows?.length) break;
  cursor = rows[rows.length - 1].id;

  for (const row of rows) {
    if (done >= limit) break;
    const perSqm = table.get(row.ccaa ?? "España") ?? fallback;
    const { data: id, error: rpcErr } = await db.rpc("seed_rent_comparable", {
      p_listing_id: row.id,
      p_price_per_sqm: perSqm,
    });
    if (rpcErr) {
      if (done === 0) console.error("rpc", rpcErr.code, rpcErr.message);
      process.exit(1);
    }
    if (id) seeded++;
    done++;
    if (done % 250 === 0) console.log(`+${done} (con comparables ${seeded})`);
  }
}

console.log(JSON.stringify({ procesados: done, conComparable: seeded }));
