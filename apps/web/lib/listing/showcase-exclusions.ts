/** IDs o prefijos de listing que no deben aparecer en vitrina/marketing (casos puntuales QA). */
const ID_PREFIX_BLOCK = ["315a1af1"];

export function isShowcaseListingExcluded(listingId: string): boolean {
  const id = listingId.toLowerCase();
  return ID_PREFIX_BLOCK.some((p) => id.startsWith(p));
}

import type { FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";

/** ROI ~8,51 % con pocos comparables suele ser techo heurístico distorsionado. */
export function isSuspiciousShowcaseRoi(
  roi: number | null | undefined,
  comparablesCount: number | null | undefined
): boolean {
  if (roi == null || !Number.isFinite(roi)) return false;
  const comps = comparablesCount ?? 0;
  if (comps >= 3) return false;
  return Math.abs(roi - 8.51) < 0.08 || (roi > 8.2 && roi < 8.8 && comps < 2);
}

export function isShowcaseRowAllowed(row: Pick<FeedShowcaseRow, "listing_id" | "roi_gross" | "comparables_count">): boolean {
  if (isShowcaseListingExcluded(String(row.listing_id))) return false;
  if (isSuspiciousShowcaseRoi(row.roi_gross, row.comparables_count)) return false;
  return true;
}