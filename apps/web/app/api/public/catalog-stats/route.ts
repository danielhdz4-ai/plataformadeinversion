import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { fetchCatalogStats } from "@/lib/catalog/fetch-catalog-stats.server";
import { createPublicClient } from "@/lib/supabase/public";
import { NextResponse } from "next/server";

export const revalidate = 300;

/** Contadores canónicos (`catalog_stats` RPC) para home y marketing. */
export async function GET() {
  const supabase = createPublicClient();
  if (!supabase) {
    return NextResponse.json({ error: "db_unavailable" }, { status: 503 });
  }
  const stats = await fetchCatalogStats(supabase, null);
  if (!stats) {
    return NextResponse.json({ error: "catalog_stats_failed" }, { status: 500 });
  }
  return NextResponse.json({
    ...stats,
    /** Alias estable para metadatos y comparación G1. */
    primaryCount: primaryCatalogCount(stats),
    generatedAt: new Date().toISOString(),
  });
}