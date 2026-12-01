"use client";

import type { ListingSummary } from "@/lib/listing/summary-types";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useEffect, useRef, useState } from "react";

async function fetchSummaries(
  ids: string[],
  mode: "whole" | "rooms",
  light: boolean
): Promise<Record<string, ListingSummary>> {
  if (ids.length === 0) return {};
  const res = await fetch("/api/listings/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: ids.slice(0, 60), mode, light }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    summaries?: Record<string, ListingSummary>;
  };
  if (res.ok) return data.summaries ?? {};
  if (res.status === 402 && data.summaries) return data.summaries;
  return {};
}

export function useListingSummaries(
  ids: string[],
  options?: { mode?: "whole" | "rooms"; detailId?: string | null }
) {
  const mode = options?.mode ?? "whole";
  const detailId = options?.detailId ?? null;
  const ent = useEntitlements();
  const detailLight = ent.loading || ent.previewMode;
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
      const batch = await fetchSummaries(current, mode, true);
      if (cancelled) return;
      setSummaries((prev) => ({ ...prev, ...batch }));
      setListLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [key, mode]);

  useEffect(() => {
    if (!detailId) {
      setDetailLoading(false);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    (async () => {
      const batch = await fetchSummaries([detailId], mode, detailLight);
      if (cancelled) return;
      setSummaries((prev) => ({ ...prev, ...batch }));
      setDetailLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [detailId, mode, detailLight]);

  const waitingDetail =
    detailId != null && detailLoading && summaries[detailId] == null;
  const loading = listLoading || waitingDetail;

  return { summaries, loading, listLoading, detailLoading };
}
