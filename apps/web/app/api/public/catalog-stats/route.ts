import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { fetchCatalogStatsReliable } from "@/lib/catalog/fetch-catalog-stats.server";
import { NextResponse } from "next/server";

export const revalidate = 300;

type CatalogStatsBody = Record<string, unknown> & { generatedAt: string; stale: boolean };

let memCache: { body: CatalogStatsBody; at: number } | null = null;
const MEM_MS = 300_000;

/** Contadores canónicos (`catalog_stats` RPC) para home y marketing. */
export async function GET() {
  const now = Date.now();
  if (memCache && now - memCache.at < MEM_MS) {
    return NextResponse.json(memCache.body);
  }

  const stats = await fetchCatalogStatsReliable(null);
  if (!stats) {
    if (memCache) {
      return NextResponse.json({ ...memCache.body, stale: true });
    }
    return NextResponse.json({ error: "catalog_stats_failed" }, { status: 500 });
  }
  const body: CatalogStatsBody = {
    ...stats,
    primaryCount: primaryCatalogCount(stats),
    generatedAt: new Date().toISOString(),
    stale: false,
  };
  memCache = { body, at: now };
  return NextResponse.json(body);
}