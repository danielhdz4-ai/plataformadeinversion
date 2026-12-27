import {
  fetchCatalogStatsLiteFallback,
  fetchCatalogStatsReliable,
  peekLastGoodCatalogStats,
} from "@/lib/catalog/fetch-catalog-stats.server";
import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import {
  dbErrorFromUnknown,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import { isListableColumnReady } from "@/lib/listing/listable-column-ready";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAppUser } from "@/lib/supabase/request-client";
import { applyCdnCacheHeaders, cacheControlForCatalogFeed } from "@/lib/api/cdn-cache";
import { entitlementsFor } from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { createMemoryStaleCache } from "@/lib/ops/memory-stale-cache";
import { countNavigableShowcaseVerified } from "@/lib/opportunities/load-feed-showcase.server";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const countBodyCache = createMemoryStaleCache<Record<string, unknown>>();

/**
 * Contador del catálogo en vivo. Solo cabeceras + COUNT: milisegundos.
 * Evita que el titular de inicio espere al lote completo de oportunidades.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }
  const cp = req.nextUrl.searchParams.get("cp")?.replace(/\D/g, "").slice(0, 5) ?? null;
  const { planId, user, isAdmin } = await getRequestPlanContext();
  const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });
  const countCacheCtl = cacheControlForCatalogFeed(req, ent.canViewSourcePortal);

  try {
    const listableColumnReady = await isListableColumnReady();
  let catalog = await fetchCatalogStatsReliable(cp?.length === 5 ? cp : null);
    if (!catalog) catalog = await fetchCatalogStatsLiteFallback();
    if (!catalog) throw new Error("catalog_stats");

    const admin = createAdminClient();
    let showcaseVisible: number | null = null;
    let showcaseRefreshedAt: string | null = null;
    try {
      const { data: meta } = await admin
        .from("feed_showcase_meta")
        .select("showcase_count, refreshed_at")
        .eq("id", 1)
        .maybeSingle();
      if (meta?.showcase_count != null) showcaseVisible = Number(meta.showcase_count);
      showcaseRefreshedAt = (meta?.refreshed_at as string) ?? null;
    } catch {
      showcaseVisible = null;
    }

    let snapshotNew7d: number | null = null;
    let snapshotOpportunities: number | null = null;
    try {
      const { data: snap } = await admin
        .from("catalog_stats_snapshot")
        .select("new_7d, opportunities_qualified")
        .eq("id", 1)
        .maybeSingle();
      if (snap?.new_7d != null) snapshotNew7d = Number(snap.new_7d);
      if (snap?.opportunities_qualified != null) {
        snapshotOpportunities = Number(snap.opportunities_qualified);
      }
    } catch {
      /* opcional */
    }

    let navigableFeed: number | null = null;
    try {
      navigableFeed = await countNavigableShowcaseVerified();
    } catch {
      navigableFeed = null;
    }
    const navigable =
      navigableFeed != null && navigableFeed > 0
        ? navigableFeed
        : showcaseVisible ?? snapshotOpportunities;
    const primary = navigable ?? primaryCatalogCount(catalog);
    const body: Record<string, unknown> = {
      total: primary,
      withAnalysis: catalog.withAnalysis,
      opportunitiesQualified: navigable ?? catalog.opportunitiesQualified,
      municipalities: catalog.municipalities,
      saleActiveTotal: catalog.saleActiveTotal,
      verifiedDiscount: catalog.verifiedDiscount,
      new7d: snapshotNew7d ?? catalog.new7d,
      listableVisible: navigable,
      showcaseVisible: navigable,
      catalog,
      cp,
      source: "feed_showcase_meta",
      showcaseRefreshedAt,
      listableColumnReady,
      stale: false,
      opportunitiesQualifiedNote:
        "total, opportunitiesQualified, listableVisible y showcaseVisible salen de feed_showcase_meta (misma fuente que el feed nacional).",
      generatedAt: new Date().toISOString(),
    };
    countBodyCache.set(body);
    const res = NextResponse.json(body);
    applyCdnCacheHeaders(res, countCacheCtl, { varyCookie: true });
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    const stale = countBodyCache.get();
    const staleMeta = countBodyCache.meta();
    const lastCatalog = peekLastGoodCatalogStats();
    const staleFresh = stale && staleMeta && Date.now() - staleMeta.at < 10 * 60_000;
    if (stale && staleFresh) {
      const res = NextResponse.json({ ...stale, stale: true });
      applyCdnCacheHeaders(res, countCacheCtl, { varyCookie: true });
      return res;
    }
    if (lastCatalog) {
      const res = NextResponse.json({
        total: primaryCatalogCount(lastCatalog),
        withAnalysis: lastCatalog.withAnalysis,
        opportunitiesQualified: lastCatalog.opportunitiesQualified,
        municipalities: lastCatalog.municipalities,
        saleActiveTotal: lastCatalog.saleActiveTotal,
        verifiedDiscount: lastCatalog.verifiedDiscount,
        new7d: lastCatalog.new7d,
        catalog: lastCatalog,
        source: "catalog_stats",
        stale: true,
        generatedAt: new Date().toISOString(),
      });
      applyCdnCacheHeaders(res, countCacheCtl, { varyCookie: true });
      return res;
    }
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/opportunities/count", message), code: "DB" },
      { status: 500 }
    );
  }
}
