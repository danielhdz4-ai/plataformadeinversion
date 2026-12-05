#!/usr/bin/env node
/**
 * Sombra motor v2 para IDs concretos + sync listings (0.4.2 por defecto).
 *
 *   ENGINE_V2=1 LISTING_IDS=ee6192ee-c8d8-4e7e-aac6-d61791295de9 node --env-file=.env.local scripts/jobs/analyze-listing-ids-shadow.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { attachSaleCompPools } from "./lib/load-sale-comps-context.mjs";
import { attachRentContext } from "./lib/load-rent-context.mjs";
import { attachCpSaleM2 } from "./lib/load-cp-sale-m2.mjs";
import { attachNotaryContext } from "./lib/load-notary-context.mjs";
import { persistListingValuations } from "./lib/persist-listing-valuation.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const rawIds = process.env.LISTING_IDS ?? process.argv.slice(2).join(",");
const ids = rawIds
  .split(/[\s,]+/)
  .map((s) => s.trim())
  .filter(Boolean);

if (!ids.length) {
  console.error("Indica LISTING_IDS=uuid,uuid…");
  process.exit(1);
}

if (process.env.ENGINE_V2 !== "1" && process.env.ENGINE_V2 !== "true") {
  console.error("ENGINE_V2=1 requerido");
  process.exit(1);
}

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
  .in("id", ids);

if (error) throw error;
if (!rows?.length) {
  console.log("Sin filas para IDs", ids);
  process.exit(0);
}

let payload = rows.map((r) => {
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
payload = await attachCpSaleM2(supabase, payload);
payload = await attachNotaryContext(supabase, payload);
payload = await attachRentContext(supabase, payload);

const runner = join(root, "scripts/jobs/lib/run-engine-shadow.mjs");
const child = spawnSync(process.execPath, [runner], {
  input: JSON.stringify(payload),
  encoding: "utf8",
  cwd: root,
  env: process.env,
  maxBuffer: 64 * 1024 * 1024,
});
if (child.status !== 0) {
  console.error(child.stderr || child.stdout);
  process.exit(child.status ?? 1);
}

const analyses = JSON.parse(child.stdout);
let upserted = 0;
for (const row of analyses) {
  const { error: upErr } = await supabase.from("listing_analysis").upsert(row, {
    onConflict: "listing_id,engine_version",
  });
  if (!upErr) upserted++;
  console.log(
    row.listing_id,
    "verified=",
    row.discount_verified,
    "conf=",
    row.data_confidence,
    "disc=",
    row.discount_conservative_pct,
    "val=",
    row.valuation_mid
  );
}
console.log("listing_analysis:", upserted, "/", analyses.length);
if (upserted > 0) {
  await persistListingValuations(supabase, analyses);
  const sync = spawnSync(process.execPath, [join(root, "scripts/jobs/sync-engine-v2-to-listings.mjs")], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (sync.status !== 0) process.exit(sync.status ?? 1);
}