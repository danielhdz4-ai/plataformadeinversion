/**
 * ENGINE v2 — modo sombra. Escribe en listing_analysis sin tocar UI.
 * Requiere: ENGINE_V2=1, SUPABASE_*, build de @pi/engine + @pi/roi-engine.
 *
 *   ENGINE_V2=1 node --env-file=.env.local scripts/jobs/analyze-listings-shadow.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { attachSaleCompPools } from "./lib/load-sale-comps-context.mjs";
import { attachRentContext } from "./lib/load-rent-context.mjs";
import { attachCpSaleM2 } from "./lib/load-cp-sale-m2.mjs";
import { attachNotaryContext } from "./lib/load-notary-context.mjs";
import { persistListingValuations } from "./lib/persist-listing-valuation.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const limit = Number(process.env.ENGINE_SHADOW_LIMIT ?? "200");
const offset = Math.max(0, Number(process.env.ENGINE_SHADOW_OFFSET ?? "0"));

if (process.env.ENGINE_V2 !== "1" && process.env.ENGINE_V2 !== "true") {
  console.log("ENGINE_V2 no activo; salida sin cambios.");
  process.exit(0);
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
  .eq("status", "active")
  .eq("operation", "sale")
  .order("scraped_at", { ascending: false })
  .range(offset, offset + limit - 1);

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
  if (upErr) {
    console.warn("upsert", row.listing_id, upErr.message);
    continue;
  }
  upserted++;
}
console.log("listing_analysis sombra:", upserted, "/", analyses.length);

if (upserted > 0) {
  const valN = await persistListingValuations(supabase, analyses);
  console.log("listing_valuation sombra:", valN, "/", analyses.length);
}

if (upserted > 0 && process.env.ENGINE_V2_SYNC_LISTINGS !== "0") {
  const sync = spawnSync(
    process.execPath,
    [join(root, "scripts/jobs/sync-engine-v2-to-listings.mjs")],
    { cwd: root, env: process.env, stdio: "inherit" }
  );
  if (sync.status !== 0) process.exit(sync.status ?? 1);
}