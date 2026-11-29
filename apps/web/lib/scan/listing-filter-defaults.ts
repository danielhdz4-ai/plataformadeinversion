import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { defaultPortalToggles, selectedPortals } from "@/lib/scan/portal-options";

/**
 * Filtros por defecto en Explorar / vista mapa.
 *
 * IMPORTANTE: han de ser neutros. Antes usaban `allowedBedrooms: [0..3]` +
 * `bedroomsMinPlus: 4` y `allowedBathrooms: [1..3]` + `bathroomsMinPlus: 4`,
 * lo que combinado exigía 4+ habitaciones Y 4+ baños: el feed de Oportunidades
 * se quedaba en 0 resultados (84 de 200 pasaban precio, 1 pasaba baños).
 */
export function defaultListingFilters(): ScanRunFilters {
  return {
    priceMin: 0,
    priceMax: 2_000_000,
    sqmMin: 0,
    sqmMax: 500,
    allowedBedrooms: [],
    bedroomsMinPlus: null,
    allowedBathrooms: [],
    bathroomsMinPlus: null,
    sourcePortals: selectedPortals(defaultPortalToggles()),
    minRoiGross: 0,
    onlyWithRoi: false,
  };
}
