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
import { countListableTrue } from "@/lib/listing/backfill-listable.server";
import { isListableColumnReady } from "@/lib/listing/listable-column-ready";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { createMemoryStaleCache } from "@/lib/ops/memory-stale-cache";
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
  const supabase = await getDbClient();
  const cp = req.nextUrl.searchParams.get("cp")?.replace(/\D/g, "").slice(0, 5) ?? null;

  try {
    const listableColumnReady = await isListableColumnReady();
    // RPC canónico con fallback COUNT: si la RPC falla (timeout/rol), no tumbar el contador.
    let catalog = await fetchCatalogStatsReliable(cp?.length === 5 ? cp : null);
    if (!catalog) catalog = await fetchCatalogStatsLiteFallback();
    if (!catalog) throw new Error("catalog_stats");

    let listableVisible: number | null = null;
    if (listableColumnReady) {
      try {
        listableVisible = (await countListableTrue(createAdminClient())) ?? null;
      } catch {
        listableVisible = null;
      }
    }

    // (1) Navegable = contado: en Inicio, "Oportunidades activas" debe coincidir con lo
    // que se puede recorrer en el feed precalculado, no con el COUNT(*) bruto.
    let showcaseVisible: number | null = null;
    try {
      const admin = createAdminClient();
      const { data: meta } = await admin
        .from("feed_showcase_meta")
        .select("showcase_count")
        .eq("id", 1)
        .maybeSingle();
      if (meta?.showcase_count != null) showcaseVisible = Number(meta.showcase_count);
    } catch {
      showcaseVisible = null;
    }

    // (6) KPI "Nuevas esta semana": COUNT en vivo (no depender de la RPC catalog_stats
    // cacheada, que puede quedar obsoleta si el seed/refresco no ha corrido).
    let new7dFresh: number | null = null;
    try {
      const admin = createAdminClient();
      const since = new Date(Date.now() - 7 * 86400000).toISOString();
      const { count } = await admin
        .from("feed_showcase")
        .select("listing_id", { count: "exact", head: true })
        .eq("verified", true)
        .gte("scraped_at", since);
      if (count != null) {
        new7dFresh = count;
        if (showcaseVisible != null && new7dFresh > showcaseVisible) {
          new7dFresh = showcaseVisible;
        }
      }
    } catch {
      new7dFresh = null;
    }

    const primary = primaryCatalogCount(catalog);
    const body: Record<string, unknown> = {
      total: primary,
      withAnalysis: catalog.withAnalysis,
      opportunitiesQualified: catalog.opportunitiesQualified,
      municipalities: catalog.municipalities,
      saleActiveTotal: catalog.saleActiveTotal,
      verifiedDiscount: catalog.verifiedDiscount,
      new7d: new7dFresh ?? catalog.new7d,
      listableVisible: showcaseVisible ?? listableVisible,
      listableVisibleRaw: listableVisible,
      showcaseVisible,
      catalog,
      cp,
      source: "catalog_stats",
      listableColumnReady,
      stale: false,
      opportunitiesQualifiedNote:
        listableVisible != null
          ? "opportunitiesQualified cuenta is_opportunity=true; listableVisible aplica is_listable estricto (ROI, renta, foto, portal, verificado)."
          : null,
      generatedAt: new Date().toISOString(),
    };
    countBodyCache.set(body);
    const res = NextResponse.json(body);
    // Caché corta: el contador debe coincidir con el feed (evita servir un total obsoleto).
    res.headers.set("Cache-Control", "private, max-age=10, stale-while-revalidate=30");
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    const stale = countBodyCache.get();
    const staleMeta = countBodyCache.meta();
    const lastCatalog = peekLastGoodCatalogStats();
    const staleFresh = stale && staleMeta && Date.now() - staleMeta.at < 10 * 60_000;
    if (stale && staleFresh) {
      const res = NextResponse.json({ ...stale, stale: true });
      res.headers.set("Cache-Control", "private, max-age=10, stale-while-revalidate=30");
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
      res.headers.set("Cache-Control", "private, max-age=30, stale-while-revalidate=600");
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
