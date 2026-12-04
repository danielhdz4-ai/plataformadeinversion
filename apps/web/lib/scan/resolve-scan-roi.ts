import { grossRoiForDisplay } from "@/lib/listing/display-roi";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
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

  const rent = resolveRentEstMonthly(price, inv?.rent_est ?? null);
  const comparablesCount = inv?.comparables_count ?? 0;
  const roi = resolveListingGrossRoiPct(price, rent, inv?.roi_gross ?? null) ?? 0;
  return { rentMonthly: rent, roiGross: roi, comparablesCount };
}

/**
 * ROI para ranking del escáner: misma regla que feed/ficha (`grossRoiForDisplay`).
 * Devuelve null si la renta no es defendible (p. ej. techo 7,8 % heurístico).
 */
export function scanRankRoiForListing(
  operation: string,
  price: number,
  bedrooms: number | null | undefined,
  inv: InvRow | undefined,
  roomComps?: RentComparable[],
  opts?: { preferStoredRoi?: boolean }
): { rentMonthly: number | null; roiGross: number | null; comparablesCount: number } {
  if (!scanOperationUsesRoi(operation)) {
    return { rentMonthly: null, roiGross: null, comparablesCount: 0 };
  }

  const rentConf = inv?.rent_confidence ?? null;
  const compN = inv?.comparables_count ?? 0;

  if (
    opts?.preferStoredRoi &&
    operation !== "buy_to_rent_rooms" &&
    inv?.roi_gross != null &&
    inv.roi_gross > 0 &&
    inv.roi_gross <= 50
  ) {
    const rent = resolveRentEstMonthly(price, inv.rent_est ?? null);
    const display = grossRoiForDisplay(inv.roi_gross, rentConf, compN, {
      salePrice: price,
      rentEstMonthly: rent,
    });
    return { rentMonthly: rent, roiGross: display, comparablesCount: compN };
  }

  const calc = scanRentAndRoiForListing(operation, price, bedrooms, inv, roomComps);
  const display = grossRoiForDisplay(calc.roiGross, rentConf, calc.comparablesCount || compN, {
    salePrice: price,
    rentEstMonthly: calc.rentMonthly,
  });
  return {
    rentMonthly: calc.rentMonthly,
    roiGross: display,
    comparablesCount: calc.comparablesCount || compN,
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