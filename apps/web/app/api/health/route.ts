import { isListableColumnReady } from "@/lib/listing/listable-column-ready";
import {
  probeSpatialRpc,
  probeSupabase,
  probeSupabaseLight,
  supabaseHostFromEnv,
} from "@/lib/ops/verify-supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { createMemoryStaleCache } from "@/lib/ops/memory-stale-cache";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const litePayloadCache = createMemoryStaleCache<{
  listingsCount: number | null;
  listableTrueCount: number | null;
  showcaseVisibleCount: number | null;
  showcaseVerifiedCount: number | null;
  listableColumnReady: boolean | null;
  lastScrapeRun?: {
    started_at: string;
    status: string;
    portal?: string | null;
    source?: string | null;
  } | null;
}>();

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
  let showcaseVisibleCount: number | null = null;
  let showcaseVerifiedCount: number | null = null;
  let lastScrapeRun: {
    started_at: string;
    status: string;
    portal?: string | null;
    source?: string | null;
  } | null = null;
  let schemaError: string | null = probe.error;
  let listingsCount = probe.listingsCount;

  const cachedLite = litePayloadCache.get();

  if (probe.reachable) {
    try {
      const spatial = await probeSpatialRpc();
      spatialRpcReady = spatial.ready;
      spatialRpcError = spatial.error;

      // lastScrapeRun: siempre (lite y no-lite) — último run real por fecha de scrapeo.
      // Se prefieren scrape_runs (source/portal); si no hay fila, max(scraped_at) de listings.
      // En lite se reutiliza el cache 60 s para mantener el endpoint por debajo de 2 s.
      if (lite && cachedLite?.lastScrapeRun) {
        lastScrapeRun = cachedLite.lastScrapeRun;
      } else try {
        const adminRun = createAdminClient();
        const { data: runs } = await adminRun
          .from("scrape_runs")
          .select("source, started_at, status")
          .order("started_at", { ascending: false })
          .limit(1);
        const run = runs?.[0] as
          | { source?: string | null; started_at?: string; status?: string }
          | undefined;
        if (run?.started_at) {
          lastScrapeRun = {
            started_at: run.started_at,
            status: run.status ?? "unknown",
            portal: run.source ?? null,
            source: run.source ?? null,
          };
        } else {
          const { data: recent } = await adminRun
            .from("listings")
            .select("scraped_at, source_portal")
            .eq("status", "active")
            .order("scraped_at", { ascending: false })
            .limit(1);
          const r = recent?.[0] as { scraped_at?: string; source_portal?: string } | undefined;
          if (r?.scraped_at) {
            lastScrapeRun = {
              started_at: r.scraped_at,
              status: "scraped",
              portal: r.source_portal ?? null,
              source: r.source_portal ?? null,
            };
          }
        }
      } catch {
        lastScrapeRun = null;
      }

      if (lite && cachedLite) {
        listableColumnReady = cachedLite.listableColumnReady;
        listableTrueCount = cachedLite.listableTrueCount;
        showcaseVisibleCount = cachedLite.showcaseVisibleCount;
        showcaseVerifiedCount = cachedLite.showcaseVerifiedCount;
        if (listingsCount == null) listingsCount = cachedLite.listingsCount;
      } else {
        const admin = createAdminClient();
        const { data: meta } = await admin
          .from("feed_showcase_meta")
          .select("listable_count, listings_count, showcase_count, verified_count")
          .eq("id", 1)
          .maybeSingle();
        if (meta?.listable_count != null) {
          listableTrueCount = Number(meta.listable_count);
          listableColumnReady = true;
        }
        if (meta?.showcase_count != null) showcaseVisibleCount = Number(meta.showcase_count);
        if (meta?.verified_count != null) showcaseVerifiedCount = Number(meta.verified_count);
        if (meta?.listable_count == null) {
          listableColumnReady = await isListableColumnReady();
        }
        if (listingsCount == null && meta?.listings_count != null) {
          listingsCount = Number(meta.listings_count);
        }
        if (listingsCount == null) {
          const { data: stats } = await admin.rpc("catalog_stats", { p_cp: null });
          const row = (stats ?? {}) as { with_analysis?: number; sale_active_total?: number };
          listingsCount = row.with_analysis ?? row.sale_active_total ?? null;
        }
        litePayloadCache.set({
          listingsCount,
          listableTrueCount,
          showcaseVisibleCount,
          showcaseVerifiedCount,
          listableColumnReady,
          lastScrapeRun,
        });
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
    showcaseVisibleCount,
    showcaseVerifiedCount,
    inventoryFunnel:
      listingsCount != null || listableTrueCount != null
        ? {
            listingsActive: listingsCount,
            listable: listableTrueCount,
            showcaseVisible: showcaseVisibleCount,
            showcaseVerified: showcaseVerifiedCount,
          }
        : null,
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
