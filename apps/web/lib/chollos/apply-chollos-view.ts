import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import { sortListingRows } from "@/lib/listing/sort-listings";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { filterListings } from "@/lib/scan/apply-scan-filters";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";

export type CholloViewRow = {
  id: string;
  price: number;
  sqm?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  source_portal?: string | null;
  source?: string | null;
  roi?: number | null;
  rentConfidence?: string | null;
};

/** Chollos: solo filtros de scan (precio, m², portal…), sin reglas de score/descuento de Oportunidades. */
export function applyChollosViewPipeline<T extends CholloViewRow>(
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
    {
      ...filters,
      minDiscountPct: 0,
      minOpportunityScore: 0,
      sellerKinds: undefined,
      maxScrapedAgeDays: undefined,
    }
  );
  return sortListingRows(base, sort, summaries);
}