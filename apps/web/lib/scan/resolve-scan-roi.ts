import { resolveUnifiedRentAndGrossRoi } from "@/lib/listing/unified-rent-roi";
import { effectiveRentConfidence } from "@/lib/listing/rent-confidence";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { isSyntheticYieldRoi } from "@/lib/listing/trustworthy-rent";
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

/** Renta y ROI bruto para ranking de scan (misma base que getListingPublicView / unified-rent-roi). */
export function scanRentAndRoiForListing(
  operation: string,
  price: number,
  bedrooms: number | null | undefined,
  inv: InvRow | undefined,
  roomComps?: RentComparable[],
  sqm?: number | null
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
    sqm: sqm ?? null,
    storedRent: inv?.rent_est ?? null,
    storedRoiGross: inv?.roi_gross ?? null,
    serpavi: null,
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

  const calc = scanRentAndRoiForListing(
    operation,
    price,
    bedrooms,
    inv,
    roomComps,
    opts?.sqm ?? null
  );
  const compsUsed = calc.comparablesCount || (inv?.comparables_count ?? 0);
  const rentConf = effectiveRentConfidence(
    inv?.rent_confidence ?? null,
    price,
    calc.rentMonthly,
    compsUsed
  );
  const roiRaw =
    calc.roiGross > 0 && calc.roiGross <= 50 ? calc.roiGross : null;

  // Renta/ROI tocados al techo heurístico (~7,8 %): usar SERPAVI si viene; si no, ocultar ROI.
  const atCeiling = isSyntheticYieldRoi(price, calc.rentMonthly, roiRaw);
  if (atCeiling) {
    const serpaviRent = monthlyRentFromSerpavi(opts?.serpavi ?? null, opts?.sqm ?? null, price);
    if (serpaviRent != null && serpaviRent > 0) {
      const serpaviRoi = resolveListingGrossRoiPct(price, serpaviRent, null);
      return {
        rentMonthly: serpaviRent,
        roiGross: serpaviRoi,
        comparablesCount: compsUsed,
        rentConfidence: "medium",
        rentBasis: "serpavi",
      };
    }
    return {
      rentMonthly: calc.rentMonthly,
      roiGross: null,
      comparablesCount: compsUsed,
      rentConfidence: rentConf,
      rentBasis: null,
    };
  }

  return {
    rentMonthly: calc.rentMonthly,
    roiGross: roiRaw,
    comparablesCount: compsUsed,
    rentConfidence: rentConf,
    rentBasis: roiRaw != null ? "unified" : null,
  };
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
          fresh_days: 7,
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