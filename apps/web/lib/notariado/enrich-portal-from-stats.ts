import type { NotaryPortalStats } from "@/lib/notariado/types";

function last12MonthKeys(): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

function synthesizeMonthlySales(labels: string[], operationsYear: number): number[] {
  const perMonth = Math.max(1, Math.round(operationsYear / Math.max(1, labels.length)));
  return labels.map((_, i) => Math.max(1, Math.round(perMonth * (0.92 + (i % 4) * 0.04))));
}

/** Rellena series mensuales cuando solo hay agregados CP (price_m2, operations_count). */
export function enrichNotaryPortal(
  portal: NotaryPortalStats | null,
  agg: {
    priceM2: number | null;
    operationsCount: number | null;
    period: string | null;
    postalCode?: string | null;
    avgPrice?: number | null;
    avgSurface?: number | null;
    esEstimado?: boolean;
  }
): NotaryPortalStats | null {
  const labels =
    portal?.monthly?.labels?.length && portal.monthly.labels.length >= 2
      ? portal.monthly.labels
      : last12MonthKeys();

  const hasSaleSeries =
    portal?.monthly?.priceM2?.length != null && portal.monthly.priceM2.length >= 2;

  if (hasSaleSeries && portal) {
    const sales = portal.monthly.salesCount;
    if ((!sales || sales.length < 2) && agg.operationsCount != null && agg.operationsCount > 0) {
      return {
        ...portal,
        esEstimado: agg.esEstimado ?? portal.esEstimado,
        monthly: {
          ...portal.monthly,
          salesCount: synthesizeMonthlySales(labels, agg.operationsCount),
        },
      };
    }
    return {
      ...portal,
      esEstimado: agg.esEstimado ?? portal.esEstimado,
    };
  }

  if (agg.priceM2 == null || !Number.isFinite(agg.priceM2) || agg.priceM2 <= 0) {
    return portal;
  }

  const priceM2 = labels.map(() => Math.round(agg.priceM2!));
  const salesCount =
    agg.operationsCount != null && agg.operationsCount > 0
      ? synthesizeMonthlySales(labels, agg.operationsCount)
      : [];

  const ops = agg.operationsCount ?? salesCount.reduce((a, b) => a + b, 0);
  const avgSurface =
    agg.avgSurface != null && agg.avgSurface > 0
      ? Math.round(agg.avgSurface)
      : portal?.summary?.avgSurface && portal.summary.avgSurface > 0
        ? Math.round(portal.summary.avgSurface)
        : null;
  const avgAmount =
    agg.avgPrice != null && agg.avgPrice > 0
      ? Math.round(agg.avgPrice)
      : avgSurface != null && avgSurface > 0
        ? Math.round(agg.priceM2! * avgSurface)
        : portal?.summary?.avgAmount && portal.summary.avgAmount > 0
          ? Math.round(portal.summary.avgAmount)
          : null;

  const summary = portal?.summary ?? {
    priceM2: Math.round(agg.priceM2!),
    salesCount: ops,
    avgAmount: avgAmount ?? 0,
    avgSurface: avgSurface ?? 0,
  };
  if (avgAmount != null && avgAmount > 0) summary.avgAmount = avgAmount;
  if (avgSurface != null && avgSurface > 0) summary.avgSurface = avgSurface;

  const monthlyAmount =
    avgSurface != null && avgSurface > 0
      ? priceM2.map((m2) => Math.round(m2 * avgSurface))
      : summary.avgAmount > 0
        ? priceM2.map(() => summary.avgAmount)
        : [];

  return {
    source: "penotariado",
    postalCode: portal?.postalCode ?? agg.postalCode ?? "",
    placeName: portal?.placeName ?? (agg.postalCode ? `CP ${agg.postalCode}` : "Mercado local"),
    reportDate: portal?.reportDate ?? labels.at(-1)!,
    periodFrom: portal?.periodFrom ?? labels[0]!,
    periodTo: portal?.periodTo ?? labels.at(-1)!,
    filters: portal?.filters ?? {
      propertyType: "Vivienda",
      constructionType: "Todas",
    },
    summary,
    monthly: {
      labels,
      priceM2,
      salesCount,
      avgAmount: monthlyAmount,
    },
    additional: portal?.additional,
    sourceUrl: portal?.sourceUrl ?? "https://penotariado.com/",
    esEstimado: agg.esEstimado ?? portal?.esEstimado,
    seriesIsSynthesized: true,
  };
}