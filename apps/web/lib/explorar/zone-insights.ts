import { portalBadge } from "@/lib/portals";

export type ZoneListingSample = {
  price: number;
  sqm?: number | null;
  source?: string | null;
  roi?: number | null;
  isOpportunity?: boolean;
};

export type ExplorarZoneInsights = {
  total: number;
  medianPrice: number | null;
  medianPriceSqm: number | null;
  withRoi: number;
  flaggedOpportunity: number;
  portals: { key: string; name: string; count: number; pct: number }[];
};

function median(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function computeExplorarZoneInsights(rows: ZoneListingSample[]): ExplorarZoneInsights {
  const prices = rows.map((r) => r.price).filter((p) => p > 0);
  const sqmVals = rows
    .filter((r) => r.sqm != null && r.sqm > 0)
    .map((r) => r.price / (r.sqm as number));
  const withRoi = rows.filter((r) => r.roi != null && Number.isFinite(r.roi)).length;
  const flaggedOpportunity = rows.filter((r) => r.isOpportunity === true).length;

  const portalCounts: Record<string, number> = {};
  for (const r of rows) {
    const key = r.source ?? "unknown";
    portalCounts[key] = (portalCounts[key] ?? 0) + 1;
  }
  const total = rows.length || 1;
  const portals = Object.entries(portalCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key, count]) => ({
      key,
      name: portalBadge(key).name,
      count,
      pct: Math.round((count / total) * 100),
    }));

  return {
    total: rows.length,
    medianPrice: median(prices),
    medianPriceSqm: median(sqmVals),
    withRoi,
    flaggedOpportunity,
    portals,
  };
}