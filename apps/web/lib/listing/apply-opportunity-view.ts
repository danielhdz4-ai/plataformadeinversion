import { computeOpportunityMetrics, opportunityMetricsFromFeed } from "@/lib/listing/opportunity-metrics";
import { listingMatchesOpportunityFilters } from "@/lib/listing/filter-opportunity";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { filterListings } from "@/lib/scan/apply-scan-filters";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { sortListingRows } from "@/lib/listing/sort-listings";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";

export type ViewListingRow = {
  id: string;
  price: number;
  roi?: number | null;
  sqm?: number | null;
  source_portal?: string | null;
  source?: string | null;
  title?: string | null;
  sourceUrl?: string | null;
  scrapedAt?: string | null;
  rentConfidence?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  /** Campos precalculados del feed (evita recomputar métricas por tarjeta). */
  opportunityScore?: number | null;
  discountPct?: number | null;
  valuationMid?: number | null;
  scoreVersion?: string | null;
  discountVerified?: boolean;
  needsReview?: boolean;
  dataConfidence?: string | null;
};

export function applyListingViewPipeline<T extends ViewListingRow>(
  rows: T[],
  filters: ScanRunFilters,
  sort: ListingSort,
  summaries: Record<string, ListingSummary | null | undefined>
): T[] {
  const base = filterListings(
    rows.map((r) => ({
      ...r,
      source_portal: r.source_portal ?? r.source,
    })),
    filters
  );

  const withOpp = base.filter((row) => {
    const summary = summaries[row.id];
    const metrics =
      summary?.opportunity ??
      opportunityMetricsFromFeed({
        price: row.price,
        sqm: row.sqm,
        roi: row.roi,
        sourcePortal: row.source_portal ?? row.source,
        title: row.title,
        sourceUrl: row.sourceUrl,
        scrapedAt: row.scrapedAt,
        rentConfidence: row.rentConfidence,
        opportunityScore: row.opportunityScore,
        discountPct: row.discountPct,
        valuationMid: row.valuationMid,
        engineV2: Boolean(row.scoreVersion),
        discountVerified: row.discountVerified,
        needsReview: row.needsReview,
        dataConfidence: row.dataConfidence,
      }) ??
      (row.opportunityScore != null || row.discountPct != null
        ? {
            ...computeOpportunityMetrics(
              {
                price: row.price,
                sqm: row.sqm,
                roi: row.roi,
                sourcePortal: row.source_portal ?? row.source,
                title: row.title,
                sourceUrl: row.sourceUrl,
                scrapedAt: row.scrapedAt,
                rentConfidence: row.rentConfidence,
              },
              summary
            ),
            opportunityScore: row.opportunityScore ?? null,
            discountPct: row.discountPct ?? null,
          }
        : computeOpportunityMetrics(
            {
              price: row.price,
              sqm: row.sqm,
              roi: row.roi,
              sourcePortal: row.source_portal ?? row.source,
              title: row.title,
              sourceUrl: row.sourceUrl,
              scrapedAt: row.scrapedAt,
              rentConfidence: row.rentConfidence,
            },
            summary
          ));
    const strict =
      (filters.minDiscountPct ?? 0) > 0 ||
      (filters.minOpportunityScore ?? 0) > 0 ||
      (filters.sellerKinds?.length ?? 0) > 0 ||
      (filters.maxScrapedAgeDays ?? 0) > 0;
    return listingMatchesOpportunityFilters(metrics, filters, {
      strictDiscount: strict,
      strictScore: strict,
    });
  });

  return sortListingRows(withOpp, sort, summaries);
}
