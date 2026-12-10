import { countListableTrue } from "@/lib/listing/backfill-listable.server";
import { isListableColumnReady } from "@/lib/listing/listable-column-ready";
import { probeSupabase, probeSupabaseLight, supabaseHostFromEnv } from "@/lib/ops/verify-supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { createMemoryStaleCache } from "@/lib/ops/memory-stale-cache";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const liteListableCache = createMemoryStaleCache<number | null>();

/** Estado plataforma — monitor externo debe esperar HTTP 200 y `ok: true`. */
export async function GET(req: NextRequest) {
  const host = supabaseHostFromEnv();
  const deep = req.nextUrl.searchParams.get("deep") === "1" || process.env.HEALTH_DEEP === "1";
  const liteParam = req.nextUrl.searchParams.get("lite");
  const lite =
    liteParam === "1" || (liteParam !== "0" && process.env.HEALTH_LITE !== "0" && !deep);

  const probe = lite ? await probeSupabaseLight() : await probeSupabase();

  let spatialRpcReady = false;
  let spatialRpcError: string | null = null;
  let listableColumnReady: boolean | null = null;
  let listableTrueCount: number | null = null;
  let lastScrapeRun: { started_at: string; status: string } | null = null;
  let schemaError: string | null = probe.error;
  let listingsCount = probe.listingsCount;

  if (lite && probe.reachable && probe.listingsOk && listingsCount == null) {
    const admin = createAdminClient();
    try {
      const { data: stats } = await admin.rpc("catalog_stats", { p_cp: null });
      const row = (stats ?? {}) as { with_analysis?: number; sale_active_total?: number };
      listingsCount = row.with_analysis ?? row.sale_active_total ?? null;
    } catch {
      /* catalog_stats opcional */
    }
    if (listingsCount == null) {
      try {
        const { count } = await admin
          .from("listings")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .eq("operation", "sale");
        if (count != null && count > 0) listingsCount = count;
      } catch {
        /* COUNT opcional */
      }
    }
  }

  if (probe.reachable) {
    try {
      const admin = createAdminClient();
      if (!lite) {
        const { data: runs } = await admin
          .from("scrape_runs")
          .select("started_at, status")
          .order("started_at", { ascending: false })
          .limit(1);
        lastScrapeRun = runs?.[0] ?? null;
      }

      const countForSpatial = probe.listingsCount ?? listingsCount ?? 0;
      if (!lite && countForSpatial > 0) {
        const { data: sample } = await admin
          .from("listings")
          .select("id")
          .eq("operation", "sale")
          .not("geom", "is", null)
          .limit(1)
          .maybeSingle();
        if (sample?.id) {
          const { error: rpcErr } = await admin.rpc("rent_comparables_near", {
            p_listing_id: sample.id,
            max_m: 1200,
            lim: 1,
            fresh_days: 7,
          });
          if (!rpcErr) {
            spatialRpcReady = true;
          } else {
            const legacy = await admin.rpc("rent_comparables_near", {
              p_listing_id: sample.id,
              max_m: 1200,
              lim: 1,
            });
            spatialRpcReady = !legacy.error;
            if (legacy.error) spatialRpcError = legacy.error.message;
            else spatialRpcError = `legacy_3arg_ok: ${rpcErr.message}`;
          }
        } else {
          spatialRpcError = "no_sale_listing_with_geom";
        }
      }
      listableColumnReady = await isListableColumnReady();
      if (listableColumnReady) {
        const cachedListable = liteListableCache.get();
        if (lite && cachedListable != null) {
          listableTrueCount = cachedListable;
        } else {
          listableTrueCount = await countListableTrue(admin);
          liteListableCache.set(listableTrueCount);
        }
      }
    } catch (e) {
      schemaError = e instanceof Error ? e.message : String(e);
    }
  }

  const schemaReady = lite
    ? probe.listingsOk
    : probe.listingsOk && (probe.listingsCount ?? 0) > 0;
  const platformOk = probe.configured && probe.reachable && probe.listingsOk;

  const payload = {
    ok: platformOk && schemaReady,
    db: probe.reachable && probe.listingsOk,
    reachable: probe.reachable,
    configured: probe.configured,
    supabaseHost: host,
    schemaReady,
    spatialRpcReady,
    spatialRpcError,
    listableColumnReady,
    listableTrueCount,
    /** Si false, comparables espaciales no fiables → renta/ROI apoyados en SERPAVI/heurística. */
    rentComparablesSpatial: spatialRpcReady ? "rpc_ok" : spatialRpcError ? "fallback_serpavi" : "unknown",
    schemaError,
    error: probe.error,
    version: "0.1.0",
    listingsCount,
    lite,
    lastScrapeRun,
    openAccess: process.env.OPEN_ACCESS === "1" || process.env.NEXT_PUBLIC_OPEN_ACCESS === "1",
    at: new Date().toISOString(),
  };

  if (!probe.configured || !probe.reachable) {
    return NextResponse.json(payload, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const cacheCtl = lite
    ? "public, max-age=30, stale-while-revalidate=300"
    : "no-store";
  return NextResponse.json(payload, {
    status: schemaReady ? 200 : 503,
    headers: { "Cache-Control": cacheCtl },
  });
}