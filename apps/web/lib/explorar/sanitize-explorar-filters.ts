import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { defaultListingFilters } from "@/lib/scan/listing-filter-defaults";

/** Explorar debe listar inventario; no heredar filtros de oportunidad demasiado estrictos. */
export function sanitizeExplorarFilters(raw: Partial<ScanRunFilters>): ScanRunFilters {
  const base = defaultListingFilters();
  return {
    ...base,
    ...raw,
    minDiscountPct: 0,
    minOpportunityScore: 0,
    minRoiGross: raw.minRoiGross ?? 0,
    onlyWithRoi: raw.onlyWithRoi === true,
    maxScrapedAgeDays: null,
    sellerKinds: undefined,
  };
}