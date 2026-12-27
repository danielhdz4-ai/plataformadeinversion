#!/usr/bin/env node
/**
 * Re-análisis v2 + notariado sobre listables con discount_verified=false (A2/A3).
 *   ENGINE_V2=1 node --env-file=.env.local scripts/jobs/reanalyze-portals-no-discount.mjs --portals=kelify,solvia --limit=200
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { attachSaleCompPools } from "./lib/load-sale-comps-context.mjs";
import { attachRentContext } from "./lib/load-rent-context.mjs";
import { attachCpSaleM2 } from "./lib/load-cp-sale-m2.mjs";
import { attachNotaryContext } from "./lib/load-notary-context.mjs";
import { publishAnalysisRowsToListings } from "./lib/publish-analysis-to-listing.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const limit = Math.max(1, Number(process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? "150"));
const portals = (
  process.argv.find((a) => a.startsWith("--portals="))?.split("=")[1] ?? "kelify,solvia"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const version = "v2-shadow-0.4.2";

if (process.env.ENGINE_V2 !== "1") {
  console.error("ENGINE_V2=1 requerido");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) process.exit(1);

const sb = createClient(url, key);
const runner = join(root, "scripts/jobs/lib/run-engine-shadow.mjs");

const PORTAL_RAW = {
  kelify: ["kelify"],
  solvia: ["solvia"],
  servihabitat: ["servihabitat"],
  hipoges: ["hipoges"],
  altamira: ["altamira"],
};

let ids = [];
for (const p of portals) {
  const vals = PORTAL_RAW[p];
  if (!vals) continue;
  const perPortal = Math.ceil(limit / portals.length);
  const { data, error } = await sb
    .from("listings")
    .select("id")
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", true)
    .in("source_portal", vals)
    .eq("opportunity_discount_verified", false)
    .order("scraped_at", { ascending: false })
    .limit(perPortal);
  if (error) throw error;
  ids.push(...(data ?? []).map((r) => r.id));
}
ids = [...new Set(ids)].slice(0, limit);
console.log(JSON.stringify({ portals, candidatos: ids.length, limit }));

if (!ids.length) process.exit(0);

const { data: rows, error: selErr } = await sb
  .from("listings")
  .select(
    `id, price, sqm, postal_code, ccaa, city, property_kind, title, scraped_at,
     listing_enrichment ( year_built, catastral_surface )`
  )
  .in("id", ids);
if (selErr) throw selErr;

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

payload = await attachSaleCompPools(sb, payload);
payload = await attachCpSaleM2(sb, payload);
payload = await attachNotaryContext(sb, payload);
payload = await attachRentContext(sb, payload);

const child = spawnSync(process.execPath, [runner], {
  input: JSON.stringify(payload),
  encoding: "utf8",
  cwd: root,
  env: process.env,
  maxBuffer: 64 * 1024 * 1024,
});
if (child.status !== 0) {
  console.error((child.stderr || child.stdout || "").slice(0, 400));
  process.exit(1);
}

const analyses = JSON.parse(child.stdout);
let upserted = 0;
let nowVerified = 0;
let confAb = 0;
for (const row of analyses) {
  const { error: upErr } = await sb.from("listing_analysis").upsert(row, {
    onConflict: "listing_id,engine_version",
  });
  if (upErr) continue;
  upserted++;
  if (row.discount_verified) nowVerified++;
  const c = String(row.data_confidence ?? "").toUpperCase();
  if (c === "A" || c === "B") confAb++;
}
if (upserted) {
  await publishAnalysisRowsToListings(sb, analyses, { version, computedAt: new Date().toISOString() });
  const { data: ref } = await sb.rpc("refresh_feed_showcase");
  console.log(
    JSON.stringify({ upserted, discount_verified_new: nowVerified, confianza_ab: confAb, refresh: ref })
  );
} else console.log(JSON.stringify({ upserted: 0 }));