import type { ListingInput, RenovationEstimate } from "./types.js";
import { resolveSqm } from "./resolve-sqm.js";

/** F3 reemplazará por `reno_cost_table` versionada; F1: rangos por alcance, sin 130€/m² fijo. */
const RENO_EUR_M2: Record<string, { low: number; high: number }> = {
  cosmetic: { low: 80, high: 180 },
  partial: { low: 350, high: 650 },
  integral: { low: 750, high: 1200 },
};

function detectScope(title: string | null, description?: string | null): keyof typeof RENO_EUR_M2 | null {
  const t = `${title ?? ""} ${description ?? ""}`.toLowerCase();
  if (/obra nueva|a estrenar/.test(t)) return null;
  if (/a reformar|para reformar|ruina|estado original/.test(t)) return "integral";
  if (/reformado|reformada|buen estado|para entrar/.test(t)) return "cosmetic";
  if (/actualizar|pintar|cosm[eé]tic/.test(t)) return "cosmetic";
  return null;
}

export function estimateRenovation(listing: ListingInput): RenovationEstimate {
  const { sqm } = resolveSqm(listing);
  const scope = detectScope(listing.title, listing.description);
  const year = listing.yearBuilt;

  if (scope == null && (year == null || year >= 1990)) {
    return {
      renoScope: null,
      renoLow: null,
      renoMid: null,
      renoHigh: null,
      renoBasis: "none",
      renoConfidence: "C",
      reason: "Estado de conservación no inferido",
    };
  }

  const pick = scope ?? (year != null && year < 1980 ? "partial" : "cosmetic");
  const band = RENO_EUR_M2[pick]!;
  const surface = sqm ?? 70;

  /** Cocina/baño + núcleo habitable; cola (garaje, porches) a €/m² marginal bajo (F3: tabla regional). */
  const fixed = 18_000;
  const coreSqm = Math.min(surface, 120);
  const tailSqm = Math.max(0, surface - 120);
  const tailFactor = pick === "integral" ? 0.1 : pick === "partial" ? 0.15 : 0.08;
  const low = Math.round(
    fixed + coreSqm * band.low * sizeDamp(surface) + tailSqm * band.low * tailFactor
  );
  const high = Math.round(
    fixed + coreSqm * band.high * sizeDamp(surface) + tailSqm * band.high * tailFactor
  );
  const mid = Math.round((low + high) / 2);

  return {
    renoScope: pick,
    renoLow: low,
    renoMid: mid,
    renoHigh: high,
    renoBasis: scope ? "listing_text" : year != null ? "catastro_age" : "default",
    renoConfidence: scope ? "B" : "C",
    reason: scope ? null : "Alcance estimado por antigüedad catastral",
  };
}

function sizeDamp(sqm: number): number {
  if (sqm <= 80) return 1;
  if (sqm <= 150) return 0.92;
  if (sqm <= 250) return 0.85;
  return 0.78;
}