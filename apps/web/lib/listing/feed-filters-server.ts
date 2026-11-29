import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";

/**
 * Filtros de feed resueltos en servidor.
 *
 * Los mismos criterios que `listingMatchesScanFilters` (lado cliente), pero aplicados
 * sobre el pool de candidatos ANTES de recortar al tamaño de respuesta. Sin esto, un
 * filtro legítimo podía devolver 0 resultados porque la página se filtraba después.
 */
export type ServerFeedFilters = Pick<
  ScanRunFilters,
  | "priceMin"
  | "priceMax"
  | "allowedBedrooms"
  | "bedroomsMinPlus"
  | "bedroomsMin"
  | "sqmMin"
  | "sqmMax"
  | "allowedBathrooms"
  | "bathroomsMinPlus"
  | "sourcePortals"
  | "minRoiGross"
  | "onlyWithRoi"
  | "maxScrapedAgeDays"
>;

function num(v: string | null): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function list(v: string | null): number[] | undefined {
  if (!v) return undefined;
  const out = v
    .split(",")
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));
  return out.length ? out : undefined;
}

export function feedFiltersFromParams(p: URLSearchParams): ServerFeedFilters {
  const portals = p.get("portals")?.split(",").filter(Boolean);
  return {
    priceMin: num(p.get("pmin")),
    priceMax: num(p.get("pmax")),
    allowedBedrooms: list(p.get("beds")),
    bedroomsMinPlus: p.get("beds4") === "1" ? 4 : undefined,
    bedroomsMin: num(p.get("bedrooms")),
    sqmMin: num(p.get("sqmMin")),
    sqmMax: num(p.get("sqmMax")),
    allowedBathrooms: list(p.get("baths")),
    bathroomsMinPlus: p.get("baths4") === "1" ? 4 : undefined,
    sourcePortals: portals?.length ? portals : undefined,
    minRoiGross: num(p.get("roi")),
    onlyWithRoi: p.get("roiOnly") === "1",
    maxScrapedAgeDays: num(p.get("fresh")),
  };
}

export function hasServerFeedFilters(f: ServerFeedFilters): boolean {
  return Boolean(
    f.priceMin ||
      (f.priceMax != null && f.priceMax < 2_000_000) ||
      f.allowedBedrooms?.length ||
      f.bedroomsMinPlus ||
      f.bedroomsMin ||
      f.sqmMin ||
      f.sqmMax ||
      f.allowedBathrooms?.length ||
      f.bathroomsMinPlus ||
      f.sourcePortals?.length
  );
}

export function serverFiltersKey(f: ServerFeedFilters): string {
  return JSON.stringify(f);
}

/** Espejo exacto de las reglas de habitaciones/baños del filtrado en cliente. */
export function matchesServerFeedFilters(
  row: {
    price: number | string;
    sqm: number | string | null;
    bedrooms: number | null;
    bathrooms: number | null;
    source_portal: string | null;
    scraped_at?: string | null;
  },
  f: ServerFeedFilters
): boolean {
  const price = Number(row.price);
  if (!Number.isFinite(price)) return false;
  if (f.priceMin != null && f.priceMin > 0 && price < f.priceMin) return false;
  if (f.priceMax != null && f.priceMax > 0 && price > f.priceMax) return false;

  const b = row.bedrooms ?? null;
  const allowed = f.allowedBedrooms ?? [];
  const plus = f.bedroomsMinPlus ?? null;
  if (allowed.length === 0 && plus == null) {
    if (typeof f.bedroomsMin === "number" && f.bedroomsMin > 0) {
      if (!(b == null || b >= f.bedroomsMin)) return false;
    }
  } else if (b != null) {
    const ok = allowed.includes(b) || (plus != null && b >= plus);
    if (!ok) return false;
  }

  const bath = row.bathrooms ?? null;
  const allowedBath = f.allowedBathrooms ?? [];
  const bathPlus = f.bathroomsMinPlus ?? null;
  if ((allowedBath.length > 0 || bathPlus != null) && bath != null) {
    const ok = allowedBath.includes(bath) || (bathPlus != null && bath >= bathPlus);
    if (!ok) return false;
  }

  const s = row.sqm != null ? Number(row.sqm) : null;
  if (s != null && Number.isFinite(s)) {
    if (f.sqmMin != null && s < f.sqmMin) return false;
    if (f.sqmMax != null && s > f.sqmMax) return false;
  }

  if (f.sourcePortals?.length) {
    if (!row.source_portal || !f.sourcePortals.includes(row.source_portal)) return false;
  }

  if (f.maxScrapedAgeDays != null && f.maxScrapedAgeDays > 0 && row.scraped_at) {
    const age = Math.floor((Date.now() - Date.parse(row.scraped_at)) / 86400000);
    if (Number.isFinite(age) && age > f.maxScrapedAgeDays) return false;
  }

  return true;
}

export function matchesRoiFilter(roi: number | null | undefined, f: ServerFeedFilters): boolean {
  const min = f.minRoiGross ?? 0;
  if (f.onlyWithRoi && (roi == null || roi <= 0)) return false;
  if (min > 0 && (roi == null || roi < min)) return false;
  return true;
}
