/**
 * Aceptación BLOQUE 3: hero + chollos solo desde feed_showcase con política de superficie.
 *   node --env-file=.env.local scripts/ops/verify-block3-hero-chollos.mjs [BASE_URL]
 */
import { createClient } from "@supabase/supabase-js";

const base = process.argv[2]?.replace(/\/$/, "") || "https://radarinversion.com";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !service) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, service, { auth: { persistSession: false } });

const ROI_CAP = 7.8;
const ROI_SYN_EPS = 0.05;

function synthetic780(roi) {
  return roi != null && Math.abs(Number(roi) - ROI_CAP) < ROI_SYN_EPS;
}

function discountOk(price, valuationMid, discountPct) {
  if (!valuationMid || valuationMid <= 0) return false;
  const implied = ((valuationMid - price) / valuationMid) * 100;
  return Math.abs(implied - discountPct) <= 0.1;
}

async function showcaseIndex() {
  const { data, error } = await admin
    .from("feed_showcase")
    .select(
      "listing_id, verified, rent_confidence, discount_pct, valuation_mid, price, roi_gross, rent_est, comparables_count"
    )
    .eq("verified", true)
    .limit(2000);
  if (error) throw error;
  const byId = new Map();
  for (const r of data ?? []) byId.set(String(r.listing_id), r);
  return byId;
}

function checkItem(label, item, showcase) {
  const id = String(item.id);
  const row = showcase.get(id);
  const issues = [];
  if (!row) issues.push("not_in_feed_showcase");
  if (item.discountVerified === false) issues.push("discountVerified_false");
  if (String(item.rentConfidence ?? row?.rent_confidence ?? "").toLowerCase() === "low") {
    issues.push("rent_confidence_low");
  }
  const roi = item.roiGross ?? item.roi ?? null;
  if (roi != null && Number(roi) > ROI_CAP + 0.001) issues.push(`roi_above_cap_${roi}`);
  if (synthetic780(roi)) issues.push(`roi_synthetic_780_${roi}`);
  const price = Number(item.price);
  const val = item.valuationMid != null ? Number(item.valuationMid) : Number(row?.valuation_mid);
  const disc =
    item.discountPct != null
      ? Number(item.discountPct)
      : val > 0
        ? ((val - price) / val) * 100
        : null;
  if (disc == null || !discountOk(price, val, disc)) issues.push("discount_valuation_mismatch");
  return { id, label, ok: issues.length === 0, issues };
}

async function main() {
  const showcase = await showcaseIndex();
  console.log("showcase_verified_rows", showcase.size);

  const heroRes = await fetch(`${base}/api/public/hero-deals`);
  const heroJson = await heroRes.json();
  const heroItems = heroJson.items ?? [];
  console.log("hero_count", heroItems.length, "http", heroRes.status);

  let fail = 0;
  let roi780 = 0;
  let rentLow = 0;
  for (const it of heroItems) {
    const r = checkItem("hero", it, showcase);
    if (String(it.rentConfidence ?? "").toLowerCase() === "low") rentLow++;
    const roi = it.roiGross;
    if (synthetic780(roi)) roi780++;
    if (!r.ok) {
      fail++;
      console.log("hero_FAIL", r.id, r.issues.join(","));
    }
  }
  console.log("hero_summary", { total: heroItems.length, fail, roi780, rentLow });

  console.log("\n(chollos requiere sesión Plus; validar en app o con cookie QA)\n");
  process.exit(fail > 0 || roi780 > 0 || rentLow > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});