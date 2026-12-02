/**
 * Auditoría diaria de calidad de datos (F6). Escribe catalog_health.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);
const failures = [];
const metrics = {};

const { data: cappedHigh, error: e1 } = await supabase
  .from("listing_investment")
  .select("listing_id", { count: "exact", head: false })
  .eq("rent_confidence", "high")
  .limit(5000);
if (e1) failures.push(`listing_investment: ${e1.message}`);
else {
  const sample = cappedHigh ?? [];
  metrics.rent_confidence_high_sample = sample.length;
}

const { count: analysisCount } = await supabase
  .from("listing_analysis")
  .select("listing_id", { count: "exact", head: true });
metrics.listing_analysis_rows = analysisCount ?? 0;

if (analysisCount > 50) {
  const { data: highs } = await supabase
    .from("listing_analysis")
    .select("discount_mid_pct")
    .gt("discount_mid_pct", 30)
    .limit(5000);
  const pct =
    highs && analysisCount
      ? Math.round(((highs.length ?? 0) / analysisCount) * 1000) / 10
      : null;
  metrics.pct_discount_mid_above_30 = pct;
  if (pct != null && pct > 5) failures.push(`discount_mid>30: ${pct}% (objetivo ≤3%)`);
}

const ok = failures.length === 0;
const { error: insErr } = await supabase.from("catalog_health").insert({
  ok,
  metrics,
  failures,
  engine_version: process.env.ENGINE_VERSION ?? null,
});
if (insErr) {
  console.error(insErr.message);
  process.exit(1);
}
console.log(JSON.stringify({ ok, failures, metrics }));
process.exit(ok ? 0 : 1);