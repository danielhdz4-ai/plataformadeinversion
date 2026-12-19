"use client";

import type { CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import { HomeCatalogStats } from "@/components/marketing/HomeCatalogStats";
import { useEffect, useState } from "react";

function hasKpis(c: CanonicalCatalogStats | null | undefined): c is CanonicalCatalogStats {
  if (!c) return false;
  return c.withAnalysis > 0 || c.saleActiveTotal > 0 || c.verifiedDiscount > 0;
}

function mapApiBody(d: Record<string, unknown>): CanonicalCatalogStats {
  return {
    saleActiveTotal: Number(d.saleActiveTotal) || 0,
    withAnalysis: Number(d.withAnalysis) || 0,
    verifiedDiscount: Number(d.verifiedDiscount) || 0,
    new7d: Number(d.new7d) || 0,
    opportunitiesQualified: Number(d.opportunitiesQualified) || 0,
    municipalities: Number(d.municipalities) || 0,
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