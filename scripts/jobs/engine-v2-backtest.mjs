/**
 * Backtest F2: distribución de descuentos y cobertura valuation (stdout JSON).
 *   ENGINE_V2=1 node --env-file=.env.local scripts/jobs/engine-v2-backtest.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { attachSaleCompPools } from "./lib/load-sale-comps-context.mjs";
import { attachRentContext } from "./lib/load-rent-context.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const limit = Number(process.env.ENGINE_BACKTEST_LIMIT ?? "400");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

const { data: rows, error } = await supabase
  .from("listings")
  .select(
    `
    id, price, sqm, postal_code, ccaa, city, property_kind, title, scraped_at,
    listing_enrichment ( year_built, catastral_surface )
  `
  )
  .eq("status", "active")
  .eq("operation", "sale")
  .order("scraped_at", { ascending: false })
  .limit(limit);

if (error) throw error;

let payload = (rows ?? []).map((r) => {
  const enr = Array.isArray(r.listing_enrichment) ? r.listing_enrichment[0] : r.listing_enrichment;
  return {
    id: r.id,
    price: Number(r.price),
    sqmListing: r.sqm != null ? Number(r.sqm) : null,
    sqmCatastro: enr?.catastral_surface != null ? Number(enr.catastral_surface) : null,
    postalCode: r.postal_code,
    ccaa: r.ccaa,
    city: r.city,
    propertyKind: r.property_kind,
    title: r.title,
    yearBuilt: enr?.year_built != null ? Number(enr.year_built) : null,
    scrapedAt: r.scraped_at,
    itpPct: 10,
  };
});

payload = await attachSaleCompPools(supabase, payload);
payload = await attachRentContext(supabase, payload);

const runner = join(root, "scripts/jobs/lib/run-engine-shadow.mjs");
const child = spawnSync(process.execPath, [runner], {
  input: JSON.stringify(payload),
  encoding: "utf8",
  cwd: root,
  env: process.env,
});
if (child.status !== 0) {
  console.error(child.stderr || child.stdout);
  process.exit(child.status ?? 1);
}

const analyses = JSON.parse(child.stdout);
const discounts = analyses
  .map((a) => a.discount_conservative_pct ?? a.discount_mid_pct)
  .filter((d) => d != null);
const high = discounts.filter((d) => d > 30).length;
const verified = analyses.filter((a) => a.discount_verified).length;
const withVal = analyses.filter((a) => a.valuation_mid != null).length;
const methods = analyses.reduce((acc, a) => {
  const m = a.valuation_method ?? "none";
  acc[m] = (acc[m] ?? 0) + 1;
  return acc;
}, {});

discounts.sort((a, b) => a - b);
const median = discounts.length ? discounts[Math.floor(discounts.length / 2)] : null;

const report = {
  engineVersion: analyses[0]?.engine_version ?? "unknown",
  sampleSize: analyses.length,
  withValuationMid: withVal,
  medianDiscountMidPct: median,
  pctDiscountAbove30: discounts.length ? (high / discounts.length) * 100 : null,
  discountVerifiedCount: verified,
  valuationMethods: methods,
  passTargetPctAbove30: high / Math.max(1, discounts.length) <= 0.03,
};

console.log(JSON.stringify(report, null, 2));
if (!report.passTargetPctAbove30) {
  console.error("FAIL: más del 3 % del muestral con descuento > 30 %");
  process.exitCode = 1;
}