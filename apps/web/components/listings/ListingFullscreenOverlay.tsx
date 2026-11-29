"use client";

import { ListingDetailFullView } from "@/components/listings/ListingDetailFullView";
import { useListingDetail } from "@/lib/listing/use-listing-detail";
import { useEffect } from "react";
import { createPortal } from "react-dom";

/** Ficha completa a pantalla completa, sin salir de la página de origen (mapa, escáner, feed). */
export function ListingFullscreenOverlay({
  listingId,
  onClose,
  backLabel = "Volver",
}: {
  listingId: string;
  onClose: () => void;
  backLabel?: string;
}) {
  const { data, loadError, summary, summaryLoading, enriching, enrichError, enrichCatastro } =
    useListingDetail(listingId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ficha completa del inmueble"
      className="fixed inset-0 z-[200] flex flex-col bg-void"
    >
      {loadError ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <div className="max-w-md space-y-4 rounded-2xl border border-line bg-surface p-8">
            <p className="text-ink">{loadError}</p>
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-semibold text-lime underline"
            >
              ← {backLabel}
            </button>
          </div>
        </div>
      ) : !data ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-ink-muted">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-lime border-t-transparent" />
          <p className="text-sm">Cargando ficha completa…</p>
          <button type="button" onClick={onClose} className="mt-2 text-xs underline">
            Cancelar
          </button>
        </div>
      ) : (
        <ListingDetailFullView
          listing={{ ...data, id: listingId }}
          summary={summary}
          summaryLoading={summaryLoading}
          backHref="#"
          backLabel={backLabel}
          onBack={onClose}
          onEnrichCatastro={() => void enrichCatastro()}
          enriching={enriching}
          enrichError={enrichError}
        />
      )}
    </div>,
    document.body
  );
}
