import { cpRadiusSteps } from "@/lib/map/cp-zone-stock";
import { ZONE_STOCK_TARGET } from "@/lib/map/cp-zone-stock";

export type CpMapRpcRow = {
  id: string;
  price: number;
  roi_gross: number | null;
  lng: number;
  lat: number;
  geocode_quality: number | null;
  rent_confidence: string | null;
  source_portal: string;
  postal_code: string | null;
};

type SupabaseRpc = {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

const MAP_PORTALS = [
  "fotocasa",
  "pisos_com",
  "kelify",
  "habitaclia",
  "hipoges",
  "solvia",
  "idealista",
] as const;

/**
 * Lectura de stock por CP (solo SELECT vía RPC). No ejecuta `tag_listings_postal_code`:
 * el etiquetado va en cron/scrape (`scripts/scrapers/lib/tag-listings-for-cp.mjs`).
 */
export async function queryListingsForCpZone(
  supabase: SupabaseRpc,
  params: {
    cp: string;
    lng: number;
    lat: number;
    radiusM: number;
    maxRows: number;
    singleRpc?: boolean;
  }
): Promise<{ rows: CpMapRpcRow[]; usedRadius: number; dbError: string | null }> {
  const merged = new Map<string, CpMapRpcRow>();
  const perPortal = Math.ceil(params.maxRows / MAP_PORTALS.length) + 50;
  const singleCpRpc = params.singleRpc !== false && process.env.MAP_CP_SINGLE_RPC !== "0";
  let usedRadius = params.radiusM;
  let dbError: string | null = null;

  for (const r of cpRadiusSteps(params.radiusM)) {
    usedRadius = r;
    merged.clear();
    const batches = singleCpRpc
      ? [
          await supabase.rpc("listings_for_postal_code", {
            p_cp: params.cp,
            p_lng: params.lng,
            p_lat: params.lat,
            p_radius_m: r,
            max_rows: params.maxRows + 50,
            portal_filter: null,
          }).then(({ data, error }) => ({ data, error })),
        ]
      : await Promise.all(
          MAP_PORTALS.map((portal) =>
            supabase.rpc("listings_for_postal_code", {
              p_cp: params.cp,
              p_lng: params.lng,
              p_lat: params.lat,
              p_radius_m: r,
              max_rows: perPortal,
              portal_filter: portal,
            })
          )
        );

    for (const { error, data } of batches) {
      if (error) {
        dbError = error.message;
        break;
      }
      for (const row of (data ?? []) as CpMapRpcRow[]) {
        merged.set(row.id, row);
      }
    }
    if (dbError) break;
    if (merged.size >= ZONE_STOCK_TARGET) break;
  }

  return { rows: [...merged.values()], usedRadius, dbError };
}