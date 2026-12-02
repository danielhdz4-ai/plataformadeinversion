import type { AnalysisContext, ListingInput, RentEstimate } from "./types.js";
import { resolveSqm } from "./resolve-sqm.js";

const RENT_MIN = 150;
const RENT_MAX = 15_000;

/**
 * v2: sin techo 0,0065×precio. Heurística solo con basis=heuristic y confianza C.
 */
export function estimateRent(listing: ListingInput, ctx: AnalysisContext): RentEstimate {
  const { sqm, confidencePenalty } = resolveSqm(listing);
  const price = listing.price;
  const base: RentEstimate = {
    rentLow: null,
    rentMid: null,
    rentHigh: null,
    rentBasis: "none",
    rentNComps: 0,
    rentConfidence: "C",
    yieldImplausible: false,
    reason: "Sin datos de alquiler",
  };

  const comps = (ctx.rentComps ?? []).filter((c) => c.price >= RENT_MIN && c.price <= RENT_MAX);
  if (comps.length >= 2 && sqm != null && sqm > 0) {
    const withM2 = comps.filter((c) => c.sqm != null && c.sqm > 20);
    let mid: number;
    let basis: RentEstimate["rentBasis"] = "comps";
    if (withM2.length >= 3) {
      const perM2 = withM2.map((c) => c.price / c.sqm!);
      perM2.sort((a, b) => a - b);
      const med = perM2[Math.floor(perM2.length / 2)]!;
      mid = Math.round(med * sqm);
    } else {
      const rents = comps.map((c) => c.price).sort((a, b) => a - b);
      mid = rents[Math.floor(rents.length / 2)]!;
    }
    const low = Math.round(mid * 0.88);
    const high = Math.round(mid * 1.12);
    const conf: RentEstimate["rentConfidence"] =
      withM2.length >= 6 && !confidencePenalty ? "A" : withM2.length >= 3 ? "B" : "C";
    const gross = price > 0 ? ((mid * 12) / price) * 100 : null;
    const yieldImplausible = gross != null && gross > 14;
    return {
      rentLow: low,
      rentMid: mid,
      rentHigh: high,
      rentBasis: basis,
      rentNComps: comps.length,
      rentConfidence: yieldImplausible ? "C" : conf,
      yieldImplausible,
      reason: yieldImplausible ? "Rentabilidad bruta fuera de rango municipal" : null,
    };
  }

  const cpRentM2 = ctx.cpRentM2 ?? ctx.serpaviRentM2;
  if (cpRentM2 != null && sqm != null && sqm > 0) {
    const mid = Math.round(cpRentM2 * effectiveRentSqm(sqm));
    const conf: RentEstimate["rentConfidence"] = ctx.serpaviRentM2 != null ? "B" : "C";
    return {
      rentLow: Math.round(mid * 0.9),
      rentMid: mid,
      rentHigh: Math.round(mid * 1.1),
      rentBasis: ctx.serpaviRentM2 != null ? "serpavi" : "cp",
      rentNComps: 0,
      rentConfidence: conf,
      yieldImplausible: false,
      reason: conf === "C" ? "Renta CP: pocos alquileres en muestra" : null,
    };
  }

  return base;
}

/** Pisos grandes: renta no crece tanto como los m² (zonas comunes, jardín). */
function effectiveRentSqm(sqm: number): number {
  if (sqm <= 90) return sqm;
  return 90 + (sqm - 90) * 0.7;
}