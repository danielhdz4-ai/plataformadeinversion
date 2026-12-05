import { decodePortalText } from "@/lib/listing/decode-portal-text";
import {
  RENT_COMPARABLE_FALLBACK_FRESH_DAYS,
} from "@/lib/listing/rent-comparable-freshness";
import type { RentComparable } from "@/lib/listing/summary-types";
import type { SupabaseClient } from "@supabase/supabase-js";

const PISOS_PORTAL = "pisos_com";

export type LoadRentComparablesOpts = {
  maxM?: number;
  limit?: number;
  /** Si hay pisos.com en radio, mostrar solo esos; si no, cualquier alquiler con enlace. */
  preferPisosCom?: boolean;
};

function mapRpcRow(
  c: Record<string, unknown>,
  meta?: { source_url: string | null; source_portal: string | null; title: string | null }
): RentComparable {
  const rawTitle = (meta?.title ?? c.title) as string | null;
  return {
    id: c.id as string,
    title: decodePortalText(rawTitle),
    price: Number(c.price),
    sqm: c.sqm != null ? Number(c.sqm) : null,
    bedrooms: c.bedrooms != null ? Number(c.bedrooms) : null,
    distanceM: Number(c.distance_m),
    sourceUrl: meta?.source_url ?? null,
    sourcePortal: meta?.source_portal ?? null,
  };
}

async function rpcComparables(
  supabase: SupabaseClient,
  listingId: string,
  maxM: number,
  lim: number,
  freshDays: number
) {
  return supabase.rpc("rent_comparables_near", {
    p_listing_id: listingId,
    max_m: maxM,
    lim,
    fresh_days: freshDays,
  });
}

export async function loadRentComparablesForListings(
  supabase: SupabaseClient,
  listingIds: string[],
  opts: LoadRentComparablesOpts = {}
): Promise<Map<string, RentComparable[]>> {
  const limit = opts.limit ?? 8;
  const preferPisosCom = opts.preferPisosCom !== false;
  const radii = [opts.maxM ?? 500, 800, 1200];
  const out = new Map<string, RentComparable[]>();

  await Promise.all(
    listingIds.map(async (listingId) => {
      let comps: Record<string, unknown>[] | null = null;

      for (const maxM of radii) {
        for (const freshDays of RENT_COMPARABLE_FALLBACK_FRESH_DAYS) {
          const { data, error } = await rpcComparables(
            supabase,
            listingId,
            maxM,
            Math.max(limit * 2, 12),
            freshDays
          );
          if (!error && data?.length) {
            comps = data as Record<string, unknown>[];
            break;
          }
        }
        if (comps?.length) break;
      }

      if (!comps?.length) {
        out.set(listingId, []);
        return;
      }

      const compIds = comps.map((c) => c.id as string);
      const { data: metaRows } = await supabase
        .from("listings")
        .select("id, source_url, source_portal, title")
        .in("id", compIds);
      const metaById = new Map(
        (metaRows ?? []).map((r) => [
          r.id as string,
          r as { source_url: string | null; source_portal: string | null; title: string | null },
        ])
      );

      let rows = comps.map((c) => mapRpcRow(c, metaById.get(c.id as string)));

      if (preferPisosCom) {
        const pisos = rows.filter((r) => r.sourcePortal === PISOS_PORTAL);
        if (pisos.length > 0) rows = pisos;
      }

      rows = rows.slice(0, limit);
      out.set(listingId, rows);
    })
  );

  return out;
}