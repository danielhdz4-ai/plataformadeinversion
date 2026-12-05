import { decodePortalText } from "@/lib/listing/decode-portal-text";
import { RENT_COMPARABLE_MAX_AGE_DAYS } from "@/lib/listing/rent-comparable-freshness";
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

export async function loadRentComparablesForListings(
  supabase: SupabaseClient,
  listingIds: string[],
  opts: LoadRentComparablesOpts = {}
): Promise<Map<string, RentComparable[]>> {
  const maxM = opts.maxM ?? 500;
  const limit = opts.limit ?? 8;
  const preferPisosCom = opts.preferPisosCom !== false;
  const out = new Map<string, RentComparable[]>();

  await Promise.all(
    listingIds.map(async (listingId) => {
      const { data: comps, error } = await supabase.rpc("rent_comparables_near", {
        p_listing_id: listingId,
        max_m: maxM,
        lim: Math.max(limit * 2, 12),
        fresh_days: RENT_COMPARABLE_MAX_AGE_DAYS,
      });
      if (error || !comps?.length) {
        out.set(listingId, []);
        return;
      }
      const compIds = (comps as { id: string }[]).map((c) => c.id);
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

      let rows = (comps as Record<string, unknown>[]).map((c) =>
        mapRpcRow(c, metaById.get(c.id as string))
      );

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