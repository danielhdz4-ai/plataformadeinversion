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

const rentCap = 0.0065;
const { data: rentRows } = await supabase
  .from("listing_investment")
  .select("listing_id, rent_est, listings!inner(price, operation, status)")
  .eq("listings.operation", "sale")
  .eq("listings.status", "active")
  .gt("rent_est", 0)
  .limit(8000);
let rentCapViolations = 0;
for (const r of rentRows ?? []) {
  const price = Number(r.listings?.price);
  const rent = Number(r.rent_est);
  if (!Number.isFinite(price) || price <= 0) continue;
  if (rent > price * rentCap * 1.02) rentCapViolations++;
}
metrics.rent_cap_violations_sample = rentCapViolations;
if (rentCapViolations > 25) {
  failures.push(`rent_est > cap ${rentCap}: ${rentCapViolations} en muestra`);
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
if (!ok && process.env.RESEND_API_KEY && process.env.OPS_ALERT_EMAIL) {
  const body = `Catalog health FAIL\n${failures.join("\n")}\n${JSON.stringify(metrics)}`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "alertas@radarinversion.com",
      to: [process.env.OPS_ALERT_EMAIL],
      subject: "[Radar] Alerta calidad catálogo",
      text: body.slice(0, 8000),
    }),
  }).catch(() => {});
}

console.log(JSON.stringify({ ok, failures, metrics }));
process.exit(ok ? 0 : 1);