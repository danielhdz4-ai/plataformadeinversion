import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import {
  fetchCatalogStatsLiteFallback,
  fetchCatalogStatsReliable,
  peekLastGoodCatalogStats,
} from "@/lib/catalog/fetch-catalog-stats.server";
import { NextResponse } from "next/server";

export const revalidate = 300;

type CatalogStatsBody = Record<string, unknown> & { generatedAt: string; stale: boolean };

let memCache: { body: CatalogStatsBody; at: number } | null = null;
const MEM_MS = 300_000;
/** Degradado (p. ej. RPC anon 500/timeout): no reintentar full RPC en cada visita. */
let degradedUntil = 0;
const DEGRADED_MS = 300_000;

/** Contadores canónicos (`catalog_stats` RPC) para home y marketing. */
export async function GET() {
  const now = Date.now();
  if (memCache && now - memCache.at < MEM_MS) {
    const hit = NextResponse.json(memCache.body);
    hit.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return hit;
  }
  if (now < degradedUntil && memCache) {
    const stale = NextResponse.json({ ...memCache.body, stale: true });
    stale.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
    return stale;
  }

  const stats = await fetchCatalogStatsReliable(null);
  if (!stats) {
    degradedUntil = now + DEGRADED_MS;
    if (memCache) {
      const stale = NextResponse.json({ ...memCache.body, stale: true });
      stale.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
      return stale;
    }
    const last = peekLastGoodCatalogStats();
    if (last) {
      const stale = NextResponse.json({
        ...last,
        primaryCount: primaryCatalogCount(last),
        generatedAt: new Date().toISOString(),
        stale: true,
      });
      stale.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
      return stale;
    }
    const lite = await fetchCatalogStatsLiteFallback();
    if (lite) {
      const body: CatalogStatsBody = {
        ...lite,
        primaryCount: primaryCatalogCount(lite),
        generatedAt: new Date().toISOString(),
        stale: true,
        degraded: true,
      };
      memCache = { body, at: now };
      const res = NextResponse.json(body);
      res.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
      return res;
    }
    return NextResponse.json(
      { error: "catalog_stats_failed", stale: false },
      { status: 503 }
    );
  }
  const body: CatalogStatsBody = {
    ...stats,
    primaryCount: primaryCatalogCount(stats),
    generatedAt: new Date().toISOString(),
    stale: false,
  };
  memCache = { body, at: now };
  degradedUntil = 0;
  const res = NextResponse.json(body);
  res.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  return res;
}