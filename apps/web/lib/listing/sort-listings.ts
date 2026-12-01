import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { computeOpportunityMetrics, type OpportunityListingInput } from "@/lib/listing/opportunity-metrics";
export function sortListingRows<
  T extends {
    price: number;
    roi?: number | null;
    sqm?: number | null;
    id?: string;
    scrapedAt?: string | null;
    opportunityScore?: number | null;
    discountPct?: number | null;
  }
>(
  rows: T[],
  sort: ListingSort,
  summaries?: Record<string, ListingSummary | null | undefined>
): T[] {
  const copy = [...rows];
  const metricsFor = (row: T) => {
    const id = row.id;
    const summary = id ? summaries?.[id] : undefined;
    if (summary?.opportunity) return summary.opportunity;
    const base = computeOpportunityMetrics(row as OpportunityListingInput, summary ?? null);
    if (row.opportunityScore != null || row.discountPct != null) {
      return {
        ...base,
        opportunityScore: row.opportunityScore ?? base.opportunityScore,
        discountPct: row.discountPct ?? base.discountPct,
      };
    }
    return base;
  };
  switch (sort) {
    case "price_asc":
      return copy.sort((a, b) => a.price - b.price);
    case "price_desc":
      return copy.sort((a, b) => b.price - a.price);
    case "newest":
      return copy.sort((a, b) => (Date.parse(b.scrapedAt ?? "") || 0) - (Date.parse(a.scrapedAt ?? "") || 0));
    case "price_sqm_asc": {
      const m2 = (r: T) => (r.sqm && r.sqm > 0 ? r.price / r.sqm : Number.POSITIVE_INFINITY);
      return copy.sort((a, b) => m2(a) - m2(b));
    }
    case "sqm_desc":
      return copy.sort((a, b) => (b.sqm ?? 0) - (a.sqm ?? 0));
    case "score_desc":
      return copy.sort(
        (a, b) => (metricsFor(b).opportunityScore ?? -1) - (metricsFor(a).opportunityScore ?? -1)
      );
    case "discount_desc":
      return copy.sort(
        (a, b) => (metricsFor(b).discountPct ?? -999) - (metricsFor(a).discountPct ?? -999)
      );
    case "roi_desc":
    default:
      return copy.sort((a, b) => (b.roi ?? -1) - (a.roi ?? -1));
  }
}
