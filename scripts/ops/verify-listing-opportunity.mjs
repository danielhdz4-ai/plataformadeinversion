#!/usr/bin/env node
/** Inspección rápida de campos oportunidad en listings + listing_analysis. */
import { createClient } from "@supabase/supabase-js";

const id = process.env.LISTING_ID ?? process.argv[2];
if (!id) {
  console.error("LISTING_ID=uuid");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) process.exit(1);

const supabase = createClient(url, key);
const version = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";

const { data: listing } = await supabase
  .from("listings")
  .select(
    "id, title, price, opportunity_discount_verified, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_data_confidence, opportunity_score"
  )
  .eq("id", id)
  .maybeSingle();

const { data: analysis } = await supabase
  .from("listing_analysis")
  .select(
    "engine_version, discount_verified, discount_conservative_pct, valuation_mid, data_confidence, needs_review"
  )
  .eq("listing_id", id)
  .eq("engine_version", version)
  .maybeSingle();

console.log(JSON.stringify({ listing, analysis }, null, 2));