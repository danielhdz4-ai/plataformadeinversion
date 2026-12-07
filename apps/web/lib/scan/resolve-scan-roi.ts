import { grossRoiForDisplay } from "@/lib/listing/display-roi";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveUnifiedRentAndGrossRoi } from "@/lib/listing/unified-rent-roi";
import { effectiveRentConfidence } from "@/lib/listing/rent-confidence";
import { resolveRentEstMonthly, isRentAtYieldCeiling } from "@/lib/listing/rent-est";
import { monthlyRentFromSerpavi } from "@/lib/listing/serpavi-rent";
import type { SerpaviMunicipalRent } from "@/lib/listing/summary-types";
import { estimateRoomRentMonthly, isRoomRentComparable } from "@/lib/listing/room-rent";
import type { RentComparable } from "@/lib/listing/summary-types";
import { scanOperationUsesRoi } from "@/lib/investment/operations";
import type { SupabaseClient } from "@supabase/supabase-js";

type InvRow = {
  rent_est: number | null;
  roi_gross: number | null;
  rent_confidence: string | null;
  comparables_count: number | null;
};

export function rentConfidenceFromCount(n: number): string | null {
  if (n >= 8) return "high";
  if (n >= 3) return "medium";
  if (n > 0) return "low";
  return null;
}

/** Renta y ROI bruto para ranking de scan según operación (misma lógica que ficha / summary). */
export function scanRentAndRoiForListing(
  operation: string,
  price: number,
  bedrooms: number | null | undefined,
  inv: InvRow | undefined,
  roomComps?: RentComparable[]
): { rentMonthly: number | null; roiGross: number; comparablesCount: number } {
  if (!scanOperationUsesRoi(operation)) {
    return { rentMonthly: null, roiGross: 0, comparablesCount: 0 };
  }

  if (operation === "buy_to_rent_rooms" && roomComps?.length) {
    const est = estimateRoomRentMonthly(roomComps, bedrooms);
    const rent = est.total;
    if (rent != null && rent > 0) {
      const roi = resolveListingGrossRoiPct(price, rent, null) ?? 0;
      return { rentMonthly: rent, roiGross: roi, comparablesCount: roomComps.length };
    }
  }

  const comparablesCount = inv?.comparables_count ?? 0;
  const unified = resolveUnifiedRentAndGrossRoi({
    price,
    sqm: null,
    storedRent: inv?.rent_est ?? null,
    storedRoiGross: inv?.roi_gross ?? null,
    serpavi: undefined,
  });
  if (unified) {
    return {
      rentMonthly: unified.rentMonthly,
      roiGross: unified.grossRoiPct,
      comparablesCount,
    };
  }
  const rent = resolveRentEstMonthly(price, inv?.rent_est ?? null);
  const roi = resolveListingGrossRoiPct(price, rent, inv?.roi_gross ?? null) ?? 0;
  return { rentMonthly: rent, roiGross: roi, comparablesCount };
}

/**
 * ROI para ranking del escáner: misma regla que feed/ficha (`grossRoiForDisplay`).
 * Devuelve null si la renta no es defendible (p. ej. techo 7,8 % heurístico).
 */
export type ScanRankRoiResult = {
  rentMonthly: number | null;
  roiGross: number | null;
  comparablesCount: number;
  rentConfidence: string | null;
  rentBasis: string | null;
};

export function scanRankRoiForListing(
  operation: string,
  price: number,
  bedrooms: number | null | undefined,
  inv: InvRow | undefined,
  roomComps?: RentComparable[],
  opts?: {
    preferStoredRoi?: boolean;
    serpavi?: SerpaviMunicipalRent | null;
    sqm?: number | null;
  }
): ScanRankRoiResult {
  if (!scanOperationUsesRoi(operation)) {
    return {
      rentMonthly: null,
      roiGross: null,
      comparablesCount: 0,
      rentConfidence: null,
      rentBasis: null,
    };
  }

  const compN = inv?.comparables_count ?? 0;

  if (
    opts?.preferStoredRoi &&
    operation !== "buy_to_rent_rooms" &&
    inv?.roi_gross != null &&
    inv.roi_gross > 0 &&
    inv.roi_gross <= 50
  ) {
    const rent = resolveRentEstMonthly(price, inv.rent_est ?? null);
    const rentConf = effectiveRentConfidence(inv?.rent_confidence ?? null, price, rent, compN);
    const display = grossRoiForDisplay(inv.roi_gross, rentConf, compN, {
      salePrice: price,
      rentEstMonthly: rent,
    });
    const serpaviFallback = applySerpaviRentFallback({
      price,
      sqm: opts?.sqm ?? null,
      serpavi: opts?.serpavi ?? null,
      storedRent: rent,
      roiGross: display,
    });
    if (serpaviFallback) {
      return {
        rentMonthly: serpaviFallback.rentMonthly,
        roiGross: serpaviFallback.roiGross,
        comparablesCount: compN,
        rentConfidence: "medium",
        rentBasis: "serpavi",
      };
    }
    return {
      rentMonthly: rent,
      roiGross: display,
      comparablesCount: compN,
      rentConfidence: rentConf,
      rentBasis: display != null ? "comps" : null,
    };
  }

  const calc = scanRentAndRoiForListing(operation, price, bedrooms, inv, roomComps);
  const compsUsed = calc.comparablesCount || compN;
  let rentMonthly = calc.rentMonthly;
  let rentConf = effectiveRentConfidence(inv?.rent_confidence ?? null, price, rentMonthly, compsUsed);
  let display = grossRoiForDisplay(calc.roiGross, rentConf, compsUsed, {
    salePrice: price,
    rentEstMonthly: rentMonthly,
  });
  let rentBasis: string | null = display != null ? "comps" : null;

  const atCeiling =
    rentMonthly != null && isRentAtYieldCeiling(price, rentMonthly);
  if (display == null && atCeiling) {
    const serpaviRent = monthlyRentFromSerpavi(opts?.serpavi ?? null, opts?.sqm ?? null, price);
    if (serpaviRent != null) {
      const roi = resolveListingGrossRoiPct(price, serpaviRent, null);
      rentMonthly = serpaviRent;
      rentConf = "medium";
      rentBasis = "serpavi";
      display =
        roi != null && roi > 0 && roi <= 50
          ? grossRoiForDisplay(roi, "medium", 0, {
              salePrice: price,
              rentEstMonthly: serpaviRent,
            }) ?? roi
          : null;
    }
  }

  return {
    rentMonthly,
    roiGross: display,
    comparablesCount: compsUsed,
    rentConfidence: rentConf,
    rentBasis,
  };
}

function applySerpaviRentFallback(input: {
  price: number;
  sqm: number | null;
  serpavi: SerpaviMunicipalRent | null;
  storedRent: number | null;
  roiGross: number | null;
}): { rentMonthly: number; roiGross: number } | null {
  if (input.roiGross != null) return null;
  if (input.storedRent == null || !isRentAtYieldCeiling(input.price, input.storedRent)) return null;
  const serpaviRent = monthlyRentFromSerpavi(input.serpavi, input.sqm, input.price);
  if (serpaviRent == null) return null;
  const roi = resolveListingGrossRoiPct(input.price, serpaviRent, null);
  if (roi == null || roi <= 0 || roi > 50) return null;
  return { rentMonthly: serpaviRent, roiGross: roi };
}

function mapRentComparable(c: Record<string, unknown>): RentComparable {
  return {
    id: c.id as string,
    title: (c.title as string) ?? null,
    price: Number(c.price),
    sqm: c.sqm != null ? Number(c.sqm) : null,
    bedrooms: c.bedrooms != null ? Number(c.bedrooms) : null,
    distanceM: c.distance_m != null ? Number(c.distance_m) : 0,
  };
}

const ROOM_COMP_LIMIT = 100;
const ROOM_RPC_CONCURRENCY = 8;

/** Comparables de habitación en alquiler (mismo RPC que `/api/listings/summary` mode=rooms). */
export async function loadRoomRentComparablesForScan(
  admin: SupabaseClient,
  listingIds: string[]
): Promise<Map<string, RentComparable[]>> {
  const out = new Map<string, RentComparable[]>();
  const ids = listingIds.slice(0, ROOM_COMP_LIMIT);
  for (let i = 0; i < ids.length; i += ROOM_RPC_CONCURRENCY) {
    const batch = ids.slice(i, i + ROOM_RPC_CONCURRENCY);
    await Promise.all(
      batch.map(async (listingId) => {
        const { data: comps, error } = await admin.rpc("rent_comparables_near", {
          p_listing_id: listingId,
          max_m: 2500,
          lim: 24,
        });
        if (error || !comps?.length) {
          out.set(listingId, []);
          return;
        }
        const roomComps = (comps as Record<string, unknown>[])
          .map(mapRentComparable)
          .filter(isRoomRentComparable)
          .slice(0, 16);
        out.set(listingId, roomComps);
      })
    );
  }
  return out;
}