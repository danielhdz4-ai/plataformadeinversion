"use client";

import { ListingFullscreenOverlay } from "@/components/listings/ListingFullscreenOverlay";
import {
  OpportunityScoreBadge,
  SellerKindBadge,
  ValuationSnippet,
} from "@/components/listings/OpportunityBadges";
import { SaveListingButton } from "@/components/listings/SaveListingButton";
import type { SidePanelListing } from "@/components/listings/ListingDetailSidePanel";
import { decodeListingTitle } from "@/lib/decode-html";
import { cleanListingTitle } from "@/lib/listing/display-title";
import { resolveListingOpportunityForUi } from "@/lib/listing/resolve-listing-opportunity-ui";
import { InvestmentPerspectivePanel } from "@/components/listings/InvestmentPerspectivePanel";
import { scoreBreakdownFromMetrics } from "@/lib/listing/opportunity-score-breakdown";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { portalBadge } from "@/lib/portals";
import { ccaaFromPostalCode } from "@/lib/spain/ccaa-from-postal";
import { PaywallCard } from "@/components/platform/PaywallCard";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { ListingThumbnailImg } from "@/components/listings/ListingThumbnailImg";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

function Stat({
  label,
  value,
  hint,
  tone,
  dataTestId,
  dataRoiPct,
  dataRentEur,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "good";
  dataTestId?: string;
  dataRoiPct?: string;
  dataRentEur?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
      <p
        className={`mt-0.5 text-lg font-extrabold tabular-nums ${tone === "good" ? "text-lime" : "text-ink"}`}
        data-testid={dataTestId}
        data-roi-pct={dataRoiPct}
        data-rent-eur={dataRentEur}
      >
        {value}
      </p>
      {hint && <p className="text-[10px] text-ink-muted">{hint}</p>}
    </div>
  );
}

/**
 * Modal de resumen de un inmueble (mapa, escáner, oportunidades). Un clic en
 * «Ver ficha completa» abre la ficha a pantalla completa sin salir de la página.
 */
export function ListingQuickView({
  listing,
  summary,
  summaryLoading,
  onClose,
  onPrev,
  onNext,
  position,
}: {
  listing: SidePanelListing | null;
  summary: ListingSummary | null;
  summaryLoading?: boolean;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  /** Texto tipo «3 de 40». */
  position?: string | null;
}) {
  const [fetched, setFetched] = useState<SidePanelListing | null>(null);
  const [full, setFull] = useState(false);
  const ent = useEntitlements();
  const listingId = listing?.id ?? null;
  const needsFetch = Boolean(listing && !listing.title && !listing.thumbnailUrl);

  useEffect(() => {
    setFetched(null);
    setFull(false);
  }, [listingId]);

  useEffect(() => {
    if (!listingId || !needsFetch) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/listings/${listingId}`);
        if (!res.ok || cancelled) return;
        const d = (await res.json()) as {
          title: string;
          property_kind?: string | null;
          price: number;
          city: string;
          source_portal: string;
          thumbnail_url?: string | null;
          bedrooms?: number;
          bathrooms?: number;
          sqm?: number;
          source_url: string;
          investment?: { rent_est: number; roi_gross: number };
        };
        if (cancelled) return;
        setFetched({
          id: listingId,
          title: d.title,
          propertyKind: d.property_kind ?? null,
          price: Number(d.price),
          city: d.city,
          sourcePortal: d.source_portal,
          thumbnailUrl: d.thumbnail_url,
          bedrooms: d.bedrooms,
          bathrooms: d.bathrooms,
          sqm: d.sqm,
          sourceUrl: d.source_url,
          roi: d.investment?.roi_gross ?? null,
          rentEst: d.investment?.rent_est ?? null,
        });
      } catch {
        /* se queda con los datos del pin */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listingId, needsFetch]);

  const closeFull = useCallback(() => setFull(false), []);

  useEffect(() => {
    if (!listingId || full) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && onPrev) onPrev();
      else if (e.key === "ArrowRight" && onNext) onNext();
      else if (e.key === "Enter" || e.key.toLowerCase() === "f") {
        if (ent.canViewFullListing) setFull(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listingId, full, onClose, onPrev, onNext, ent.canViewFullListing]);

  const resolved =
    fetched && listing
      ? {
          ...fetched,
          feedOpportunityScore: listing.feedOpportunityScore,
          feedDiscountPct: listing.feedDiscountPct,
          feedValuationMid: listing.feedValuationMid,
          feedEngineV2: listing.feedEngineV2,
          feedDiscountVerified: listing.feedDiscountVerified,
          feedNeedsReview: listing.feedNeedsReview,
          feedDataConfidence: listing.feedDataConfidence,
        }
      : (fetched ?? listing);
  if (!resolved || typeof document === "undefined") return null;

  const portal = portalBadge(resolved.sourcePortal);
  const title = cleanListingTitle(resolved.title ?? "Inmueble", resolved.propertyKind ?? null);
  const sqm = resolveListingSqm(resolved.sqm, resolved.title);
  const publicView = (resolved as { publicView?: { roi?: number | null; rentEst?: number | null } })
    .publicView;
  const rent =
    publicView?.rentEst ??
    resolved.rentEst ??
    summary?.roi.rentEstMonthly ??
    resolveRentEstMonthly(
      resolved.price,
      (resolved as { investment?: { rent_est?: number } }).investment?.rent_est ?? null
    );
  const roiFromListing = resolveListingGrossRoiPct(resolved.price, rent, resolved.roi ?? null);
  const roi =
    publicView?.roi ??
    resolved.roi ??
    roiFromListing ??
    summary?.roi.grossRoiPct ??
    null;
  const m2 = summary?.pricePerSqm ?? (sqm && sqm > 0 ? resolved.price / sqm : null);
  const opp = resolveListingOpportunityForUi({
    price: resolved.price,
    sqm,
    title: resolved.title,
    sourcePortal: resolved.sourcePortal,
    sourceUrl: resolved.sourceUrl,
    displayRoi: roi,
    summary,
    feed: resolved,
  });
  const specs = [
    resolved.bedrooms != null ? `${resolved.bedrooms} hab.` : null,
    resolved.bathrooms != null ? `${resolved.bathrooms} baños` : null,
    sqm != null ? `${sqm} m²` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const vsCp = summary?.neighborhood.vsCpPct ?? null;
  const roomEst = summary?.roomRent?.estimatePerRoom ?? null;

  const calcCcaa = ccaaFromPostalCode(
    (resolved as { postal_code?: string | null }).postal_code ?? summary?.postalCode ?? null
  );
  const calcHref = `/app/calculator?price=${Math.round(resolved.price)}&rent=${Math.round(rent ?? 0)}${calcCcaa ? `&ccaa=${encodeURIComponent(calcCcaa)}` : ""}`;

  return (
    <>
      {createPortal(
        <div className="fixed inset-0 z-[150] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <button
            type="button"
            aria-label="Cerrar resumen"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Resumen: ${title}`}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-line bg-deep shadow-2xl sm:rounded-3xl md:flex-row"
          >
            <div className="relative h-52 shrink-0 bg-void md:h-auto md:w-[42%]">
              <ListingThumbnailImg
                listingId={resolved.id}
                thumbnailUrl={resolved.thumbnailUrl}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
              <span className="absolute left-3 top-3 rounded-full bg-void/70 px-2.5 py-1 text-[10px] font-bold uppercase text-ink backdrop-blur">
                {portal.name}
              </span>
              {position && (
                <span className="absolute bottom-3 left-3 rounded-full bg-void/70 px-2.5 py-1 text-[10px] font-semibold tabular-nums text-ink backdrop-blur">
                  {position}
                </span>
              )}
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3 px-5 pt-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <SellerKindBadge kind={opp.sellerKind} />
                    {!opp.discountVerified &&
                      opp.discountPct != null &&
                      opp.discountPct >= 5 && (
                        <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                          Descuento estimado
                        </span>
                      )}
                    <span data-testid="ficha-score" data-score={opp.opportunityScore ?? ""}>
                    <OpportunityScoreBadge
                      score={opp.opportunityScore}
                      breakdown={scoreBreakdownFromMetrics(opp, {
                        roiPct: roi,
                        vsCpPct: vsCp,
                        yearBuilt: summary?.catastralYearBuilt ?? null,
                        rentConfidence: summary?.roi.rentConfidence ?? null,
                      })}
                    />
                    </span>
                  </div>
                  <h2 className="mt-2 line-clamp-2 text-lg font-extrabold capitalize leading-tight text-ink">
                    {title}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {[resolved.city ? decodeListingTitle(resolved.city) : null, specs].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {onPrev && (
                    <button
                      type="button"
                      onClick={onPrev}
                      aria-label="Inmueble anterior"
                      className="rounded-lg px-2 py-1 text-ink-muted hover:bg-raised hover:text-ink"
                    >
                      ←
                    </button>
                  )}
                  {onNext && (
                    <button
                      type="button"
                      onClick={onNext}
                      aria-label="Inmueble siguiente"
                      className="rounded-lg px-2 py-1 text-ink-muted hover:bg-raised hover:text-ink"
                    >
                      →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar resumen"
                    className="rounded-lg px-2 py-1 text-xl leading-none text-ink-muted hover:bg-raised hover:text-ink"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {opp.valuationMid != null ? (
                  <ValuationSnippet
                    price={resolved.price}
                    valuationMid={opp.valuationMid}
                    valuationLow={opp.valuationLow}
                    valuationHigh={opp.valuationHigh}
                    discountPct={opp.discountPct}
                  />
                ) : (
                  <p className="text-2xl font-extrabold tabular-nums text-ink">
                    {resolved.price.toLocaleString("es-ES")} €
                  </p>
                )}

                {summary?.priceDrop && summary.priceDrop.pct > 0 && (
                  <p className="inline-flex rounded-lg bg-mint/10 px-2.5 py-1 text-xs font-bold tabular-nums text-mint">
                    ↓ Bajó {summary.priceDrop.pct.toFixed(1)} % de{" "}
                    {Math.round(summary.priceDrop.from).toLocaleString("es-ES")} €
                  </p>
                )}

                {!ent.canViewMarketAnalysis && !ent.loading && (
                  <PaywallCard
                    compact
                    title="Análisis de mercado"
                    description="En el plan Gratis ves precio y ROI del escaparate. Valoración, comparables, notariado e INE están en Starter y Plus."
                    primaryLabel="Desbloquear análisis"
                    bullets={[
                      "Ficha completa con gráficos y comparables",
                      "Enlace al anuncio original en el portal",
                      "Análisis IA y exportación",
                    ]}
                  />
                )}

                {summary?.investmentPerspective && (
                  <InvestmentPerspectivePanel perspective={summary.investmentPerspective} compact />
                )}

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Stat
                    label="ROI bruto"
                    value={roi != null ? `${roi.toFixed(2)} %` : summaryLoading ? "…" : "—"}
                    tone={roi != null && roi >= 6 ? "good" : undefined}
                    dataTestId="ficha-roi-pct"
                    dataRoiPct={roi != null ? roi.toFixed(2) : undefined}
                  />
                  <Stat
                    label="Renta estimada"
                    value={rent != null ? `${Math.round(rent).toLocaleString("es-ES")} €` : summaryLoading ? "…" : "—"}
                    dataTestId="ficha-rent-eur"
                    dataRentEur={rent != null ? String(Math.round(rent)) : undefined}
                    hint="al mes"
                  />
                  <Stat
                    label="Precio / m²"
                    value={m2 != null ? `${Math.round(m2).toLocaleString("es-ES")} €` : "—"}
                  />
                  <Stat
                    label="Vs. media del CP"
                    value={vsCp != null ? `${vsCp > 0 ? "+" : ""}${vsCp.toFixed(1)} %` : summaryLoading ? "…" : "—"}
                    tone={vsCp != null && vsCp < 0 ? "good" : undefined}
                  />
                  {roomEst != null && (
                    <Stat
                      label="Por habitación"
                      value={`${Math.round(roomEst).toLocaleString("es-ES")} €`}
                      hint="alquiler/mes"
                    />
                  )}
                  {summary?.catastralYearBuilt != null && (
                    <Stat label="Construcción" value={String(summary.catastralYearBuilt)} hint="Catastro" />
                  )}
                </div>

                {summaryLoading && !summary && (
                  <p className="text-[11px] text-ink-muted">Calculando valoración y comparables…</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line bg-deep px-5 py-4">
                {ent.canViewFullListing ? (
                  <button
                    type="button"
                    onClick={() => setFull(true)}
                    className="rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-lime-ink transition hover:brightness-105"
                    autoFocus
                  >
                    Ver ficha completa ⤢
                  </button>
                ) : (
                  <Link href="/app/premium?plan=starter" className="btn btn-primary">
                    Ver ficha completa (de pago)
                  </Link>
                )}
                <SaveListingButton listingId={resolved.id} compact />
                <Link
                  href={calcHref}
                  className="rounded-full border border-line px-4 py-2.5 text-xs font-semibold text-ink hover:border-lime/60 hover:text-lime"
                >
                  Calculadora
                </Link>
                {ent.canViewSourcePortal && resolved.sourceUrl ? (
                  <a
                    href={resolved.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto text-xs font-medium text-ink-muted underline hover:text-ink"
                  >
                    Ver anuncio original en {portal.name}
                  </a>
                ) : (
                  <span className="ml-auto text-[11px] text-ink-muted">
                    Anuncio original:{" "}
                    <Link href="/app/premium" className="underline hover:text-lime">
                      planes de pago
                    </Link>
                  </span>
                )}
              </div>
              <p className="hidden px-5 pb-3 text-[10px] text-ink-muted md:block">
                Atajos: Intro o F = ficha completa · ← → = navegar · Esc = cerrar
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
      {full && ent.canViewFullListing && (
        <ListingFullscreenOverlay listingId={resolved.id} onClose={closeFull} backLabel="Volver al resumen" />
      )}
    </>
  );
}
