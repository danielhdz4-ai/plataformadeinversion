import { computeListable } from "@/lib/listing/compute-listable";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

export const BACKFILL_LISTABLE_PAGE_SIZE = 500;
const UPDATE_CONCURRENCY = 25;

type ListingRow = {
  id: string;
  price: number | null;
  sqm: number | null;
  title: string | null;
  property_kind: string | null;
  thumbnail_url: string | null;
  source_portal: string | null;
  opportunity_score: number | null;
  opportunity_discount_pct: number | null;
  opportunity_valuation_mid: number | null;
  opportunity_engine_version: string | null;
  opportunity_discount_verified: boolean | null;
  opportunity_data_confidence: string | null;
  opportunity_needs_review: boolean | null;
  listing_investment:
    | {
        rent_est: number | null;
        roi_gross: number | null;
        rent_confidence: string | null;
        comparables_count: number | null;
      }
    | {
        rent_est: number | null;
        roi_gross: number | null;
        rent_confidence: string | null;
        comparables_count: number | null;
      }[]
    | null;
};

async function updateRow(admin: Admin, row: ListingRow): Promise<boolean> {
  const inv = Array.isArray(row.listing_investment)
    ? row.listing_investment[0]
    : row.listing_investment;
  const listable = computeListable({
    price: Number(row.price),
    sqm: row.sqm,
    title: row.title,
    propertyKind: row.property_kind,
    rentEst: inv?.rent_est ?? null,
    roiGross: inv?.roi_gross ?? null,
    rentConfidence: inv?.rent_confidence ?? null,
    comparablesCount: inv?.comparables_count ?? null,
    opportunityScore: row.opportunity_score,
    opportunityValuationMid: row.opportunity_valuation_mid,
    opportunityDiscountPct: row.opportunity_discount_pct,
    thumbnailUrl: row.thumbnail_url,
    sourcePortal: row.source_portal,
  });
  const { error } = await admin
    .from("listings")
    .update({
      is_listable: listable.isListable,
      listable_reason: listable.reason,
    })
    .eq("id", row.id);
  return !error;
}

/** Una página del backfill (ventas activas, orden por id). */
export async function backfillListablePage(
  admin: Admin,
  offset: number
): Promise<{ processed: number; updated: number; done: boolean }> {
  const { data: rows, error } = await admin
    .from("listings")
    .select(
      "id, price, sqm, title, property_kind, thumbnail_url, source_portal, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, opportunity_needs_review, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)"
    )
    .eq("status", "active")
    .eq("operation", "sale")
    .order("id")
    .range(offset, offset + BACKFILL_LISTABLE_PAGE_SIZE - 1);

  if (error) throw error;
  if (!rows?.length) return { processed: 0, updated: 0, done: true };

  let updated = 0;
  for (let i = 0; i < rows.length; i += UPDATE_CONCURRENCY) {
    const chunk = rows.slice(i, i + UPDATE_CONCURRENCY) as ListingRow[];
    const ok = await Promise.all(chunk.map((row) => updateRow(admin, row)));
    updated += ok.filter(Boolean).length;
  }

  return {
    processed: rows.length,
    updated,
    done: rows.length < BACKFILL_LISTABLE_PAGE_SIZE,
  };
}

/** Procesa páginas hasta `deadlineMs` (máx. duración Vercel). */
export async function backfillListableUntilDeadline(
  admin: Admin,
  startOffset: number,
  deadlineMs: number
): Promise<{
  startOffset: number;
  endOffset: number;
  processed: number;
  updated: number;
  done: boolean;
}> {
  let offset = startOffset;
  let processed = 0;
  let updated = 0;
  let done = false;

  while (Date.now() < deadlineMs) {
    const page = await backfillListablePage(admin, offset);
    processed += page.processed;
    updated += page.updated;
    done = page.done;
    if (done || page.processed === 0) break;
    offset += BACKFILL_LISTABLE_PAGE_SIZE;
  }

  return { startOffset, endOffset: offset, processed, updated, done };
}

export async function countListableTrue(admin: Admin): Promise<number | null> {
  const { count, error } = await admin
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", true);
  if (error) return null;
  return count ?? 0;
}