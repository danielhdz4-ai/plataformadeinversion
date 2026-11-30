"use client";

import { ListingDetailFullView } from "@/components/listings/ListingDetailFullView";
import { PaywallCard } from "@/components/platform/PaywallCard";
import { AnalysisProgress, useAutoStep, type ProgressStep } from "@/components/ui/AnalysisProgress";
import { useListingDetail } from "@/lib/listing/use-listing-detail";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useEffect } from "react";
import { createPortal } from "react-dom";

const FICHA_STEPS: ProgressStep[] = [
  { label: "Datos del inmueble", detail: "Leyendo precio, superficie y características" },
  { label: "Estudiando su zona", detail: "Compraventas del Notariado, alquileres y tendencia de precios" },
  { label: "Calculando valor y rentabilidad" },
  { label: "Montando la ficha" },
];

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
  const ent = useEntitlements();
  const { data, loadError, summary, summaryLoading, enriching, enrichError, enrichCatastro } =
    useListingDetail(ent.canViewFullListing ? listingId : null);

  const step = useAutoStep(FICHA_STEPS.length, ent.canViewFullListing && !data, 1600);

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

  if (!ent.loading && !ent.canViewFullListing) {
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[200] grid place-items-center bg-void/90 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-lg space-y-4">
          <PaywallCard
            title="Ficha completa"
            description="La ficha con mercado, notariado, Catastro y calculadora integrada es parte de Starter y Plus."
            bullets={[
              "Enlaces al anuncio publicado en el portal",
              "Histórico y comparables de la zona",
              "Exportación e informes",
            ]}
            secondaryHref={undefined}
          />
          <button type="button" onClick={onClose} className="btn btn-ghost w-full">
            ← {backLabel}
          </button>
        </div>
      </div>,
      document.body
    );
  }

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
        <div className="grid flex-1 place-items-center p-4">
          <AnalysisProgress
            title="Preparando la ficha"
            subtitle="Análisis del inmueble"
            steps={FICHA_STEPS}
            activeIndex={step}
            onClose={onClose}
          />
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
