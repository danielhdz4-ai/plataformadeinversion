import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ListingDetailSidePanel, type SidePanelListing } from "@/components/listings/ListingDetailSidePanel";
import { useListingSummaries } from "@/lib/listing/use-listing-summaries";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";

/** Lo mínimo que trae un pin del mapa para abrir la ficha sin esperar a nada. */
export type PinListingHint = {
  id: string;
  price?: number | null;
  roi?: number | null;
};

type ApiListing = {
  id: string;
  title: string | null;
  price: number;
  city: string | null;
  postal_code: string | null;
  property_kind: string | null;
  source_portal: string | null;
  source_url: string | null;
  thumbnail_url: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sqm: number | null;
  investment?: { rent_est: number | null; roi_gross: number | null } | null;
};

/**
 * Ficha en modal lateral para mapas. Muestra la tarjeta al instante con los
 * datos del pin y enriquece con el detalle del anuncio + resumen de mercado.
 */
export function MapListingDetailModal({
  listingId,
  hint,
  onClose,
  returnTo,
}: {
  listingId: string | null;
  hint?: PinListingHint | null;
  onClose: () => void;
  returnTo?: string;
}) {
  const searchParams = useSearchParams();
  const [apiListing, setApiListing] = useState<ApiListing | null>(null);
  const [loading, setLoading] = useState(false);
  const [summaryMode, setSummaryMode] = useState<"whole" | "rooms">("whole");

  useEffect(() => {
    setApiListing(null);
    if (!listingId) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/listings/${listingId}`);
        if (!res.ok) return;
        const data = (await res.json()) as ApiListing;
        if (!cancelled) setApiListing(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  useEffect(() => {
    setSummaryMode("whole");
  }, [listingId]);

  const ids = listingId ? [listingId] : [];
  const { summaries, listLoading, detailLoading } = useListingSummaries(ids, {
    mode: summaryMode,
    detailId: listingId,
  });

  const resolveReturnTo = useCallback(() => {
    if (returnTo) return returnTo;
    const q = searchParams.toString();
    return q ? `?${q}` : "/app/scan";
  }, [returnTo, searchParams]);

  const listing: SidePanelListing | null = listingId
    ? {
        id: listingId,
        title: apiListing?.title ?? (loading ? null : "Inmueble seleccionado"),
        propertyKind: apiListing?.property_kind ?? null,
        price: apiListing?.price ?? hint?.price ?? 0,
        city: apiListing?.city ?? null,
        sourcePortal: apiListing?.source_portal ?? null,
        thumbnailUrl: apiListing?.thumbnail_url ?? null,
        bedrooms: apiListing?.bedrooms ?? null,
        bathrooms: apiListing?.bathrooms ?? null,
        sqm:
          apiListing?.sqm != null
            ? resolveListingSqm(apiListing.sqm, apiListing.title)
            : undefined,
        roi: apiListing?.investment?.roi_gross ?? hint?.roi ?? null,
        rentEst: apiListing?.investment?.rent_est ?? null,
        sourceUrl: apiListing?.source_url ?? null,
      }
    : null;

  return (
    <>
      {listing && (
        <button
          type="button"
          aria-label="Cerrar ficha"
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
          onClick={onClose}
        />
      )}
      <ListingDetailSidePanel
        listing={listing}
        summary={listingId ? summaries[listingId] ?? null : null}
        summaryLoading={Boolean(listingId && !summaries[listingId] && (listLoading || loading))}
        detailLoading={detailLoading}
        summaryMode={summaryMode}
        onSummaryModeChange={setSummaryMode}
        onClose={onClose}
        showEmptyState={false}
        returnTo={resolveReturnTo()}
      />
    </>
  );
}
