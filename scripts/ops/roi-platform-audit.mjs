/**
 * Panorama de datos de rentabilidad (`listing_investment` + oportunidades).
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const path of ["/tmp/vercel-prod.env", "apps/web/.env.local", ".env.local"]) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      const k = line.slice(0, i).trim();
      if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
    }
  } catch {}
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const { count: salesActive } = await db
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("operation", "sale")
  .eq("status", "active");

const { count: salesNoCp } = await db
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("operation", "sale")
  .eq("status", "active")
  .is("postal_code", null);

const { count: withInv } = await db
  .from("listing_investment")
  .select("listing_id, listings!inner(id)", { count: "exact", head: true })
  .eq("listings.operation", "sale")
  .eq("listings.status", "active");

const { count: opportunities } = await db
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("operation", "sale")
  .eq("status", "active")
  .eq("is_opportunity", true);

const conf = { high: 0, medium: 0, low: 0, null: 0 };
const roiBuckets = { none: 0, under5: 0, b5_8: 0, b8_12: 0, over12: 0, absurd: 0 };
let offset = 0;
const page = 1000;

while (true) {
  const { data, error } = await db
    .from("listing_investment")
    .select("rent_confidence, roi_gross, listings!inner(operation, status)")
    .eq("listings.operation", "sale")
    .eq("listings.status", "active")
    .range(offset, offset + page - 1);
  if (error) throw error;
  if (!data?.length) break;
  for (const row of data) {
    const c = row.rent_confidence ?? "null";
    conf[c] = (conf[c] ?? 0) + 1;
    const roi = Number(row.roi_gross);
    if (!Number.isFinite(roi) || roi <= 0) roiBuckets.none++;
    else if (roi > 25) roiBuckets.absurd++;
    else if (roi < 5) roiBuckets.under5++;
    else if (roi < 8) roiBuckets.b5_8++;
    else if (roi <= 12) roiBuckets.b8_12++;
    else roiBuckets.over12++;
  }
  offset += data.length;
  if (data.length < page) break;
}

const { data: rentCp } = await db.rpc("rent_price_by_postal");
const topRoi = await db
  .from("listing_investment")
  .select("rent_est, roi_gross, rent_confidence, listings!inner(id, title, price, postal_code, operation, status)")
  .eq("listings.operation", "sale")
  .eq("listings.status", "active")
  .gt("roi_gross", 0)
  .lte("roi_gross", 25)
  .order("roi_gross", { ascending: false })
  .limit(5);

console.log(
  JSON.stringify(
    {
      ok: true,
      at: new Date().toISOString(),
      salesActive,
      salesMissingPostal: salesNoCp,
      withInvestment: withInv,
      investmentCoveragePct: salesActive
        ? Math.round((withInv / salesActive) * 1000) / 10
        : null,
      opportunities,
      rentCpCount: rentCp?.length ?? null,
      rentConfidence: conf,
      roiDistribution: roiBuckets,
      topRoiSample: (topRoi.data ?? []).map((r) => ({
        id: r.listings?.id,
        price: r.listings?.price,
        cp: r.listings?.postal_code,
        roi: r.roi_gross,
        rent: r.rent_est,
        confidence: r.rent_confidence,
      })),
    },
    null,
    2
  )
);