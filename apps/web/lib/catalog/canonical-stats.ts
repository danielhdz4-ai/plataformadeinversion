/**
 * Forma canónica de `catalog_stats` RPC (PROMPT 16 G1).
 * Home, landing, /app/inicio, APIs y metadatos deben usar estos campos.
 */
export type CanonicalCatalogStats = {
  saleActiveTotal: number;
  withAnalysis: number;
  verifiedDiscount: number;
  new7d: number;
  opportunitiesQualified: number;
  municipalities: number;
};

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export function mapCatalogStatsRpc(raw: Record<string, unknown> | null | undefined): CanonicalCatalogStats {
  const row = raw ?? {};
  return {
    saleActiveTotal: num(row.sale_active_total),
    withAnalysis: num(row.with_analysis),
    verifiedDiscount: num(row.verified_discount),
    new7d: num(row.new_7d),
    opportunitiesQualified: num(row.opportunities_qualified),
    municipalities: num(row.municipalities),
  };
}

/** Anuncios con análisis de motor (titular «analizados»). */
export function primaryCatalogCount(stats: CanonicalCatalogStats): number {
  return stats.withAnalysis > 0 ? stats.withAnalysis : stats.saleActiveTotal;
}

export function catalogStatsParity(
  a: CanonicalCatalogStats,
  b: CanonicalCatalogStats
): string[] {
  const keys = [
    "saleActiveTotal",
    "withAnalysis",
    "verifiedDiscount",
    "new7d",
    "opportunitiesQualified",
    "municipalities",
  ] as const;
  const mismatches: string[] = [];
  for (const k of keys) {
    if (a[k] !== b[k]) mismatches.push(`${k}: ${a[k]} ≠ ${b[k]}`);
  }
  return mismatches;
}