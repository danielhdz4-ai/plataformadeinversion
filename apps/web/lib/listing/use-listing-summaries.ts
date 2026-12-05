"use client";

import { fetchListingSummary } from "@/lib/listing/fetch-listing-summary";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useEffect, useRef, useState } from "react";

export function useListingSummaries(
  ids: string[],
  options?: { mode?: "whole" | "rooms"; detailId?: string | null }
) {
  const mode = options?.mode ?? "whole";
  const detailId = options?.detailId ?? null;
  const ent = useEntitlements();
  const detailLight = ent.loading || !ent.canViewMarketAnalysis;
  const [summaries, setSummaries] = useState<Record<string, ListingSummary>>({});
  const [listLoading, setListLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const key = ids.slice().sort().join(",");
  const idsRef = useRef(ids);
  idsRef.current = ids;

  useEffect(() => {
    const current = idsRef.current;
    if (current.length === 0) {
      setSummaries((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      setListLoading(false);
      return;
    }
    let cancelled = false;
    setListLoading(true);
    (async () => {
      const batch = await fetchListingSummary(current, { mode, light: true });
      if (cancelled) return;
      setSummaries((prev) => ({ ...prev, ...batch }));
      setListLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [key, mode]);

  useEffect(() => {
    if (!detailId || ent.loading) {
      setDetailLoading(false);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    (async () => {
      const batch = await fetchListingSummary([detailId], { mode, light: detailLight });
      if (cancelled) return;
      setSummaries((prev) => ({ ...prev, ...batch }));
      setDetailLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [detailId, mode, detailLight, ent.loading]);

  const waitingDetail =
    detailId != null && detailLoading && summaries[detailId] == null;
  const loading = listLoading || waitingDetail;

  return { summaries, loading, listLoading, detailLoading };
}
