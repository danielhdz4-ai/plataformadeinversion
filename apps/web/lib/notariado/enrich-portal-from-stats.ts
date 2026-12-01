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
        monthly: {
          ...portal.monthly,
          salesCount: synthesizeMonthlySales(labels, agg.operationsCount),
        },
      };
    }
    return portal;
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
    summary: portal?.summary ?? {
      priceM2: Math.round(agg.priceM2!),
      salesCount: ops,
      avgAmount: 0,
      avgSurface: 0,
    },
    monthly: {
      labels,
      priceM2,
      salesCount,
      avgAmount: priceM2.map((m2) => Math.round(m2 * 90)),
    },
    additional: portal?.additional,
    sourceUrl: portal?.sourceUrl ?? "https://penotariado.com/",
  };
}