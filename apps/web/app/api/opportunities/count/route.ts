import { fetchCatalogStats } from "@/lib/catalog/fetch-catalog-stats.server";
import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import {
  dbErrorFromUnknown,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import { isListableColumnReady } from "@/lib/listing/listable-column-ready";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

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
    const catalog = await fetchCatalogStats(supabase, cp?.length === 5 ? cp : null);
    if (!catalog) throw new Error("catalog_stats");

    const primary = primaryCatalogCount(catalog);
    const res = NextResponse.json({
      total: primary,
      withAnalysis: catalog.withAnalysis,
      opportunitiesQualified: catalog.opportunitiesQualified,
      municipalities: catalog.municipalities,
      saleActiveTotal: catalog.saleActiveTotal,
      verifiedDiscount: catalog.verifiedDiscount,
      new7d: catalog.new7d,
      catalog,
      cp,
      source: "catalog_stats",
      listableColumnReady,
      generatedAt: new Date().toISOString(),
    });
    res.headers.set("Cache-Control", "private, max-age=60, stale-while-revalidate=300");
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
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
