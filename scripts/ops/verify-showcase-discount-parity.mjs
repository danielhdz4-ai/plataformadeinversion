/**
 * Paridad descuento vitrina vs (valoración - precio) / valoración.
 *   node --env-file=.env.local scripts/ops/verify-showcase-discount-parity.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await admin
  .from("feed_showcase")
  .select("listing_id, price, discount_pct, valuation_mid")
  .eq("verified", true)
  .limit(200);
if (error) {
  console.error(error);
  process.exit(1);
}
let bad = 0;
for (const r of data ?? []) {
  const price = Number(r.price);
  const val = Number(r.valuation_mid);
  const disc = Number(r.discount_pct);
  if (!val || val <= 0) continue;
  const implied = ((val - price) / val) * 100;
  if (Math.abs(implied - disc) > 0.15) {
    bad++;
    if (bad <= 5) console.log("mismatch", r.listing_id, { disc, implied: implied.toFixed(2) });
  }
}
console.log("rows", data?.length ?? 0, "mismatch", bad);
process.exit(bad > 0 ? 1 : 0);