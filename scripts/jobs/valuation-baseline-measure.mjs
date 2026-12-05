#!/usr/bin/env node
/**
 * PROMPT 15 §5.B — línea base legacy (distribución valoración/precio y descuentos).
 * node --env-file=.env.local scripts/jobs/valuation-baseline-measure.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);
const limit = Number(process.env.BASELINE_LIMIT ?? "2000");

const { data, error } = await supabase
  .from("listings")
  .select("id, price, sqm, property_kind, opportunity_valuation_mid, opportunity_discount_pct")
  .eq("status", "active")
  .eq("operation", "sale")
  .not("opportunity_valuation_mid", "is", null)
  .limit(limit);

if (error) throw error;

const ratios = [];
let disc25 = 0;
let disc30 = 0;
for (const r of data ?? []) {
  const price = Number(r.price);
  const val = Number(r.opportunity_valuation_mid);
  if (price > 0 && val > 0) ratios.push(val / price);
  const d = r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null;
  if (d != null && d > 25) disc25++;
  if (d != null && d > 30) disc30++;
}

ratios.sort((a, b) => a - b);
const pct = (p) => ratios[Math.floor((p / 100) * (ratios.length - 1))] ?? null;
const n = data?.length ?? 0;

console.log(
  JSON.stringify(
    {
      sample: n,
      ratio_p10: pct(10),
      ratio_median: pct(50),
      ratio_p90: pct(90),
      pct_discount_gt_25: n ? disc25 / n : null,
      pct_discount_gt_30: n ? disc30 / n : null,
      generatedAt: new Date().toISOString(),
    },
    null,
    2
  )
);