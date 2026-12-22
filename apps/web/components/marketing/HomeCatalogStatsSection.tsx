"use client";

import type { CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import { HomeCatalogStats } from "@/components/marketing/HomeCatalogStats";
import { useEffect, useState } from "react";

function numField(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0;
}

function hasKpis(c: CanonicalCatalogStats | null | undefined): c is CanonicalCatalogStats {
  if (!c) return false;
  return (
    c.withAnalysis > 0 ||
    c.saleActiveTotal > 0 ||
    c.verifiedDiscount > 0 ||
    c.opportunitiesQualified > 0
  );
}

function mapApiBody(d: Record<string, unknown>): CanonicalCatalogStats {
  return {
    saleActiveTotal: numField(d.saleActiveTotal),
    withAnalysis: numField(d.withAnalysis),
    verifiedDiscount: numField(d.verifiedDiscount),
    new7d: numField(d.new7d),
    opportunitiesQualified: numField(d.opportunitiesQualified),
    municipalities: numField(d.municipalities),
  };
}

/** KPIs canónicos: SSR + refetch si la página ISR venía con 0-0-0. */
export function HomeCatalogStatsSection({ initial }: { initial: CanonicalCatalogStats | null }) {
  const [catalog, setCatalog] = useState<CanonicalCatalogStats | null>(
    hasKpis(initial) ? initial : null
  );

  useEffect(() => {
    if (hasKpis(catalog)) return;
    let cancelled = false;
    void fetch("/api/public/catalog-stats", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: Record<string, unknown> | null) => {
        if (cancelled || !body) return;
        const next = mapApiBody(body);
        if (hasKpis(next)) setCatalog(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [catalog]);

  return <HomeCatalogStats catalog={catalog} />;
}