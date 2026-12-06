#!/usr/bin/env node
/**
 * Cobertura motor v2 en catálogo activo (listings + listing_analysis).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const version = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";

if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

const { count: active } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale");

const { count: synced } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("opportunity_engine_version", version)
  .not("opportunity_data_confidence", "is", null);

const { count: verified } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("opportunity_discount_verified", true);

const { count: analysis } = await supabase
  .from("listing_analysis")
  .select("listing_id", { count: "exact", head: true })
  .eq("engine_version", version);

const pct = active ? Math.round(((synced ?? 0) / active) * 1000) / 10 : 0;
const report = {
  engineVersion: version,
  activeSale: active ?? 0,
  listingsSyncedV2: synced ?? 0,
  listingsSyncedPct: pct,
  listingAnalysisRows: analysis ?? 0,
  discountVerified: verified ?? 0,
  at: new Date().toISOString(),
};

console.log(JSON.stringify(report, null, 2));
process.exit(pct >= 99 ? 0 : 2);