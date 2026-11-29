import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { SELLER_KIND_LABEL } from "@/lib/listing/seller-kind";
import { SCAN_PORTALS } from "@/lib/scan/portal-options";

export type ActiveChip = { key: string; label: string; clear: (f: ScanRunFilters) => ScanRunFilters };

const eur = (n: number) => `${Math.round(n).toLocaleString("es-ES")} €`;

/** Resumen legible de los filtros activos, cada uno con su forma de quitarlo. */
export function activeFilterChips(f: ScanRunFilters): ActiveChip[] {
  const out: ActiveChip[] = [];
  if ((f.priceMin ?? 0) > 0) out.push({ key: "pmin", label: `Desde ${eur(f.priceMin!)}`, clear: (x) => ({ ...x, priceMin: 0 }) });
  if (f.priceMax != null && f.priceMax < 2_000_000)
    out.push({ key: "pmax", label: `Hasta ${eur(f.priceMax)}`, clear: (x) => ({ ...x, priceMax: 2_000_000 }) });
  if ((f.sqmMin ?? 0) > 0) out.push({ key: "smin", label: `≥ ${f.sqmMin} m²`, clear: (x) => ({ ...x, sqmMin: 0 }) });
  if (f.sqmMax != null && f.sqmMax < 500) out.push({ key: "smax", label: `≤ ${f.sqmMax} m²`, clear: (x) => ({ ...x, sqmMax: 500 }) });
  const allBeds = (f.allowedBedrooms?.length ?? 0) >= 4 && f.bedroomsMinPlus === 4;
  const allBaths = (f.allowedBathrooms?.length ?? 0) >= 3 && f.bathroomsMinPlus === 4;
  if (!allBeds && (f.allowedBedrooms?.length || f.bedroomsMinPlus)) {
    const parts = [...(f.allowedBedrooms ?? []).map((n) => (n === 0 ? "estudio" : String(n))), ...(f.bedroomsMinPlus ? ["4+"] : [])];
    out.push({ key: "beds", label: `Hab.: ${parts.join(", ")}`, clear: (x) => ({ ...x, allowedBedrooms: [], bedroomsMinPlus: null }) });
  }
  if (!allBaths && (f.allowedBathrooms?.length || f.bathroomsMinPlus)) {
    const parts = [...(f.allowedBathrooms ?? []).map(String), ...(f.bathroomsMinPlus ? ["4+"] : [])];
    out.push({ key: "baths", label: `Baños: ${parts.join(", ")}`, clear: (x) => ({ ...x, allowedBathrooms: [], bathroomsMinPlus: null }) });
  }
  if ((f.minRoiGross ?? 0) > 0)
    out.push({ key: "roi", label: `ROI ≥ ${f.minRoiGross} %`, clear: (x) => ({ ...x, minRoiGross: 0, onlyWithRoi: false }) });
  if ((f.minDiscountPct ?? 0) > 0) out.push({ key: "disc", label: `Descuento ≥ ${f.minDiscountPct} %`, clear: (x) => ({ ...x, minDiscountPct: 0 }) });
  if ((f.minOpportunityScore ?? 0) > 0) out.push({ key: "score", label: `Score ≥ ${f.minOpportunityScore}`, clear: (x) => ({ ...x, minOpportunityScore: 0 }) });
  if (f.sellerKinds?.length)
    out.push({ key: "seller", label: f.sellerKinds.map((k) => SELLER_KIND_LABEL[k]).join(" / "), clear: (x) => ({ ...x, sellerKinds: undefined }) });
  if (f.sourcePortals?.length && f.sourcePortals.length < SCAN_PORTALS.length)
    out.push({
      key: "portals",
      label: f.sourcePortals.map((id) => SCAN_PORTALS.find((p) => p.id === id)?.label ?? id).join(", "),
      clear: (x) => ({ ...x, sourcePortals: undefined }),
    });
  if (f.rentConfidenceMin)
    out.push({ key: "rconf", label: f.rentConfidenceMin === "high" ? "Alquiler: confianza alta" : "Alquiler: confianza media+", clear: (x) => ({ ...x, rentConfidenceMin: null }) });
  if (f.maxScrapedAgeDays) out.push({ key: "age", label: `≤ ${f.maxScrapedAgeDays} días`, clear: (x) => ({ ...x, maxScrapedAgeDays: null }) });
  return out;
}
