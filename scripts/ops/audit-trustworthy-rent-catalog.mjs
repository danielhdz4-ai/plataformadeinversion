/**
 * Recuento catálogo: is_listable vs renta real (hasTrustworthyRentBasis).
 * node --env-file=apps/web/.env.local scripts/ops/audit-trustworthy-rent-catalog.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable, hasTrustworthyRentBasis } from "../jobs/lib/compute-listable.mjs";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const SELECT =
  "id, title, city, price, sqm, property_kind, thumbnail_url, source_portal, is_listable, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)";

async function countHead(filters) {
  let q = sb.from("listings").select("id", { count: "exact", head: true });
  for (const [k, v] of Object.entries(filters)) {
    if (v && typeof v === "object" && v.op === "eq") q = q.eq(k, v.val);
    else if (v === true) q = q.eq(k, true);
  }
  q = q.eq("status", "active").eq("operation", "sale");
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

const listableDb = await countHead({ is_listable: true });
const saleActive = await countHead({});

let offset = 0;
const page = 1000;
let scanned = 0;
let trustworthy = 0;
let listableTrue = 0;
let listableButBadRent = 0;
let passCompute = 0;
const failHistogram = new Map();

while (true) {
  const { data, error } = await sb
    .from("listings")
    .select(SELECT)
    .eq("status", "active")
    .eq("operation", "sale")
    .order("id")
    .range(offset, offset + page - 1);
  if (error) throw error;
  const rows = data ?? [];
  if (!rows.length) break;
  for (const r of rows) {
    scanned++;
    const inv = Array.isArray(r.listing_investment) ? r.listing_investment[0] : r.listing_investment;
    const price = Number(r.price);
    const basisOk = hasTrustworthyRentBasis({
      price,
      rentEst: inv?.rent_est != null ? Number(inv.rent_est) : null,
      roiGross: inv?.roi_gross != null ? Number(inv.roi_gross) : null,
      rentConfidence: inv?.rent_confidence ?? null,
      comparablesCount: inv?.comparables_count ?? null,
    });
    if (basisOk) trustworthy++;
    const { isListable, reason } = computeListable({
      price,
      sqm: r.sqm != null ? Number(r.sqm) : null,
      title: r.title,
      propertyKind: r.property_kind,
      rentEst: inv?.rent_est != null ? Number(inv.rent_est) : null,
      roiGross: inv?.roi_gross != null ? Number(inv.roi_gross) : null,
      rentConfidence: inv?.rent_confidence ?? null,
      comparablesCount: inv?.comparables_count ?? null,
      opportunityScore: r.opportunity_score != null ? Number(r.opportunity_score) : null,
      opportunityValuationMid:
        r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null,
      opportunityDiscountPct:
        r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null,
      thumbnailUrl: r.thumbnail_url,
      sourcePortal: r.source_portal,
    });
    if (r.is_listable) listableTrue++;
    if (r.is_listable && !basisOk) listableButBadRent++;
    if (isListable) passCompute++;
    if (!isListable && reason) {
      for (const part of String(reason).split(",")) {
        failHistogram.set(part, (failHistogram.get(part) ?? 0) + 1);
      }
    }
  }
  offset += rows.length;
  if (rows.length < page) break;
  if (offset % 10000 === 0) console.error("scan", offset);
}

const topFails = [...failHistogram.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

console.log(
  JSON.stringify(
    {
      saleActive,
      is_listable_db: listableDb,
      scanned,
      trustworthyRentBasis: trustworthy,
      is_listable_rows_seen: listableTrue,
      listable_but_synthetic_rent: listableButBadRent,
      pass_computeListable: passCompute,
      topFailReasons: Object.fromEntries(topFails),
      generatedAt: new Date().toISOString(),
    },
    null,
    2
  )
);