"use client";

import type { ListingDetailData } from "@/components/listings/ListingDetailFullView";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { useCallback, useEffect, useState } from "react";

/** Carga ficha + resumen completo de un anuncio (página y overlay a pantalla completa). */
export function useListingDetail(id: string | null) {
  const [data, setData] = useState<ListingDetailData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ListingSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [enriching, setEnriching] = useState(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!id) return;
    setLoadError(null);
    try {
      const res = await fetch(`/api/listings/${id}`);
      const body = (await res.json()) as Record<string, unknown>;
      if (!res.ok || body.error) {
        setData(null);
        setLoadError(
          res.status === 404
            ? "Este inmueble no existe o ya no está activo."
            : String(body.error ?? "Error al cargar la ficha.")
        );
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
    if (!id) return;
    let cancelled = false;
    setSummaryLoading(true);
    (async () => {
      try {
        const res = await fetch("/api/listings/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [id], light: false }),
        });
        if (cancelled) return;
        if (!res.ok) return;
        const body = (await res.json()) as { summaries: Record<string, ListingSummary> };
        if (!cancelled) setSummary(body.summaries?.[id] ?? null);
      } catch {
        /* resumen opcional: la ficha se muestra igual */
      } finally {
        if (!cancelled) setSummaryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const enrichCatastro = useCallback(async () => {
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
  }, [id, reload]);

  return { data, loadError, summary, summaryLoading, enriching, enrichError, enrichCatastro, reload };
}
