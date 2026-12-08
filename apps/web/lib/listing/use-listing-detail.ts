"use client";

import type { ListingDetailData } from "@/components/listings/ListingDetailFullView";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useCallback, useEffect, useState } from "react";

/** Carga ficha + resumen completo de un anuncio (página y overlay a pantalla completa). */
export function useListingDetail(id: string | null) {
  const ent = useEntitlements();
  const summaryLight = ent.loading || ent.previewMode;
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
      const detail = body as unknown as ListingDetailData & {
        publicView?: { opportunity?: ListingSummary["opportunity"] };
      };
      setData(detail);
      const pubOpp = detail.publicView?.opportunity;
      if (pubOpp) {
        setSummary((prev) => (prev ? { ...prev, opportunity: pubOpp } : prev));
      }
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
        const load = async (light: boolean) => {
          const res = await fetch("/api/listings/summary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: [id], light }),
          });
          if (!res.ok) return null;
          const body = (await res.json()) as { summaries: Record<string, ListingSummary> };
          return body.summaries?.[id] ?? null;
        };
        const fast = await load(true);
        if (cancelled) return;
        if (fast) setSummary(fast);
        if (!cancelled) setSummaryLoading(false);
        if (!summaryLight) {
          const full = await load(false);
          if (!cancelled && full) setSummary(full);
        }
      } catch {
        /* resumen opcional: la ficha se muestra igual */
      } finally {
        if (!cancelled) setSummaryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, summaryLight]);

  useEffect(() => {
    const pubOpp = (
      data as { publicView?: { opportunity?: ListingSummary["opportunity"] } } | null
    )?.publicView?.opportunity;
    if (!pubOpp) return;
    setSummary((s) => {
      if (!s) return s;
      if (
        s.opportunity.opportunityScore === pubOpp.opportunityScore &&
        s.opportunity.discountPct === pubOpp.discountPct &&
        Boolean(s.opportunity.discountVerified) === Boolean(pubOpp.discountVerified)
      ) {
        return s;
      }
      return { ...s, opportunity: pubOpp };
    });
  }, [data]);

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
    enriching,
    enrichError,
    enrichCatastro,
    reload,
    contentLocked: !ent.loading && !ent.canViewFullListing,
  };
}
