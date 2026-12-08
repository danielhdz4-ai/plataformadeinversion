/**
 * Distribución is_listable por ciudad/portal + ejemplos (catálogo completo).
 * node --env-file=apps/web/.env.local scripts/ops/listable-distribution-report.mjs
 */
import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const MAJOR = [
  { key: "Madrid", match: (c) => /^madrid$/i.test(c) },
  { key: "Barcelona", match: (c) => /^barcelona$/i.test(c) },
  { key: "Valencia", match: (c) => /^valencia$/i.test(c) },
  { key: "Sevilla", match: (c) => /^sevilla$/i.test(c) },
  { key: "Málaga", match: (c) => /^m[aá]laga$/i.test(c) },
];

const SELECT =
  "id, title, city, price, sqm, source_portal, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, thumbnail_url, listable_reason, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)";

const { count: totalListable } = await sb
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

const byCity = new Map();
const byPortal = new Map();
const majorCounts = Object.fromEntries(MAJOR.map((m) => [m.key, 0]));
let offset = 0;
const page = 1000;
const topSamples = [];

while (true) {
  const { data, error } = await sb
    .from("listings")
    .select(SELECT)
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", true)
    .order("opportunity_score", { ascending: false })
    .range(offset, offset + page - 1);
  if (error) throw error;
  if (!data?.length) break;
  for (const r of data) {
    const city = String(r.city ?? "unknown").trim();
    byCity.set(city, (byCity.get(city) ?? 0) + 1);
    const portal = String(r.source_portal ?? "unknown").toLowerCase();
    byPortal.set(portal, (byPortal.get(portal) ?? 0) + 1);
    for (const m of MAJOR) {
      if (m.match(city)) majorCounts[m.key] += 1;
    }
  }
  if (topSamples.length < 5) {
    for (const r of data) {
      if (topSamples.length >= 5) break;
      const inv = Array.isArray(r.listing_investment) ? r.listing_investment[0] : r.listing_investment;
      topSamples.push({ ...r, listing_investment: inv });
    }
  }
  offset += data.length;
  if (data.length < page) break;
}

console.log(
  JSON.stringify(
    {
      totalListable: totalListable ?? offset,
      byCityTop25: Object.fromEntries([...byCity.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)),
      byPortal: Object.fromEntries([...byPortal.entries()].sort((a, b) => b[1] - a[1])),
      majorCityCounts: majorCounts,
      majorBelow50: Object.fromEntries(
        Object.entries(majorCounts).filter(([, n]) => n < 50)
      ),
      samples: topSamples,
    },
    null,
    2
  )
);