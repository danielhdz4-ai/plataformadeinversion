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

/** Filas de `listings_for_postal_code_map` (metadatos para pines sin 2.ª query). */
export type CpMapRpcRowHydrated = CpMapRpcRow & {
  title: string | null;
  property_kind: string | null;
  source_url: string | null;
  city: string | null;
  thumbnail_url: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sqm: number | null;
  scraped_at: string | null;
  rent_est: number | null;
  comparables_count: number | null;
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

const MAP_RPC_NAME =
  process.env.MAP_CP_USE_MAP_RPC === "0" ? "listings_for_postal_code" : "listings_for_postal_code_map";

export function cpMapRowHydrated(
  row: CpMapRpcRow | CpMapRpcRowHydrated
): row is CpMapRpcRowHydrated {
  return "scraped_at" in row && "title" in row;
}

/**
 * Lectura de stock por CP (solo SELECT vía RPC). No ejecuta `tag_listings_postal_code`.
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
    /** Stock mínimo antes de ampliar radio (mapa: más bajo = menos rondas RPC). */
    stockTarget?: number;
    /** Máximo de pasos de radio (default 2 para latencia mapa). */
    maxRadiusSteps?: number;
  }
): Promise<{
  rows: (CpMapRpcRow | CpMapRpcRowHydrated)[];
  usedRadius: number;
  dbError: string | null;
  rpcName: string;
}> {
  const merged = new Map<string, CpMapRpcRow | CpMapRpcRowHydrated>();
  const perPortal = Math.ceil(params.maxRows / MAP_PORTALS.length) + 50;
  const singleCpRpc = params.singleRpc !== false && process.env.MAP_CP_SINGLE_RPC !== "0";
  const stockTarget = params.stockTarget ?? ZONE_STOCK_TARGET;
  const radiusSteps = cpRadiusSteps(params.radiusM).slice(0, Math.max(1, params.maxRadiusSteps ?? 2));
  let usedRadius = params.radiusM;
  let dbError: string | null = null;
  let rpcName = MAP_RPC_NAME;

  const callRpc = async (fn: string, args: Record<string, unknown>) => {
    const { data, error } = await supabase.rpc(fn, args);
    return { data, error };
  };

  for (const r of radiusSteps) {
    usedRadius = r;
    merged.clear();
    let batches: { data: unknown; error: { message: string } | null }[];

    if (singleCpRpc) {
      let batch = await callRpc(rpcName, {
        p_cp: params.cp,
        p_lng: params.lng,
        p_lat: params.lat,
        p_radius_m: r,
        max_rows: params.maxRows + 50,
        portal_filter: null,
      });
      if (
        batch.error &&
        rpcName === "listings_for_postal_code_map" &&
        /listings_for_postal_code_map|could not find/i.test(batch.error.message)
      ) {
        rpcName = "listings_for_postal_code";
        batch = await callRpc(rpcName, {
          p_cp: params.cp,
          p_lng: params.lng,
          p_lat: params.lat,
          p_radius_m: r,
          max_rows: params.maxRows + 50,
          portal_filter: null,
        });
      }
      batches = [batch];
    } else {
      batches = await Promise.all(
        MAP_PORTALS.map((portal) =>
          callRpc(rpcName, {
            p_cp: params.cp,
            p_lng: params.lng,
            p_lat: params.lat,
            p_radius_m: r,
            max_rows: perPortal,
            portal_filter: portal,
          })
        )
      );
    }

    for (const { error, data } of batches) {
      if (error) {
        dbError = error.message;
        break;
      }
      for (const row of (data ?? []) as (CpMapRpcRow | CpMapRpcRowHydrated)[]) {
        merged.set(row.id, row);
      }
    }
    if (dbError) break;
    if (merged.size >= stockTarget) break;
  }

  return { rows: [...merged.values()], usedRadius, dbError, rpcName };
}