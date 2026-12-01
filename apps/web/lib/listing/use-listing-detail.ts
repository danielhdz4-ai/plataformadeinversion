"use client";

import type { ListingDetailData } from "@/components/listings/ListingDetailFullView";
import { fetchListingSummary } from "@/lib/listing/fetch-listing-summary";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useCallback, useEffect, useState } from "react";

/** Carga ficha + resumen completo de un anuncio (página y overlay a pantalla completa). */
export function useListingDetail(id: string | null) {
  const ent = useEntitlements();
  const [data, setData] = useState<ListingDetailData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ListingSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryEnriching, setSummaryEnriching] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!id) return;
    setLoadError(null);
    try {
      const res = await fetch(`/api/listings/${id}`);
      const body = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        setData(null);
        setLoadError(
          res.status === 404
            ? "Este inmueble no existe o ya no está activo."
            : String(body.error ?? "Error al cargar la ficha.")
        );
        return;
      }
      if (body.error && !body.premiumRequired) {
        setData(null);
        setLoadError(String(body.error));
        return;
      }
      setData(body as unknown as ListingDetailData);
    } catch {
      setData(null);
      setLoadError("No se pudo cargar la ficha. Revisa tu conexión e inténtalo de nuevo.");
    }
  }, [id]);

  useEffect(() => {
    setData(null);
    setSummary(null);
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!id || ent.loading) return;
    let cancelled = false;
    const controller = new AbortController();
    setSummary(null);
    setSummaryLoading(true);
    setSummaryEnriching(false);
    (async () => {
      try {
        const paid = ent.canViewMarketAnalysis;
        if (!paid) {
          const batch = await fetchListingSummary([id], { light: true, signal: controller.signal });
          if (cancelled) return;
          setSummary(batch[id] ?? null);
          return;
        }
        const quick = await fetchListingSummary([id], { light: true, signal: controller.signal });
        if (cancelled) return;
        setSummary(quick[id] ?? null);
        setSummaryLoading(false);
        setSummaryEnriching(true);
        const full = await fetchListingSummary([id], { light: false, signal: controller.signal });
        if (cancelled) return;
        if (full[id]) setSummary(full[id]!);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      } finally {
        if (!cancelled) {
          setSummaryLoading(false);
          setSummaryEnriching(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [id, ent.loading, ent.canViewMarketAnalysis]);

  const enrichCatastro = useCallback(async () => {
    if (!ent.canViewFullListing) return;
    if (!id) return;
    setEnriching(true);
    setEnrichError(null);
    try {
      const res = await fetch(`/api/listings/${id}/enrich`, { method: "POST" });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setEnrichError(
          body.error ??
            (res.status === 400
              ? "Este anuncio no tiene ubicación en mapa (falta geolocalización)."
              : "No se pudo consultar Catastro. Inténtalo de nuevo.")
        );
        return;
      }
      void reload();
    } finally {
      setEnriching(false);
    }
  }, [id, reload, ent.canViewFullListing]);

  return {
    data,
    loadError,
    summary,
    summaryLoading,
    summaryEnriching,
    enriching,
    enrichError,
    enrichCatastro,
    reload,
    contentLocked: !ent.loading && !ent.canViewFullListing,
  };
}
