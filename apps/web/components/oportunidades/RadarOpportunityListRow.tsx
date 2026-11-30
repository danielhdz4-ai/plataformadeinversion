"use client";

import type { RadarOpportunityCardProps } from "@/components/oportunidades/RadarOpportunityCard";
import { decodeListingTitle } from "@/lib/decode-html";
import { computeOpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { SELLER_KIND_LABEL } from "@/lib/listing/seller-kind";
import { listingDetailHref } from "@/lib/listing/return-navigation";
import { usePaywallModal } from "@/components/platform/PaywallModalProvider";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import Link from "next/link";
import { useEffect, useState } from "react";

function proxiedThumb(url: string | null | undefined) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return `/api/image-proxy?u=${encodeURIComponent(url)}`;
  return url;
}

export function RadarOpportunityListRow(props: RadarOpportunityCardProps) {
  const {
    listingId,
    title,
    city,
    price,
    sourcePortal,
    thumbnailUrl,
    bedrooms,
    bathrooms,
    sqm,
    roi,
    sourceUrl,
    scrapedAt,
    summary,
    selected,
    onSelect,
    returnTo,
    compareSelected = false,
    onCompareToggle,
  } = props;

  const ent = useEntitlements();
  const { openPaywall } = usePaywallModal();
  const portalAllowed = ent.canViewSourcePortal && Boolean(sourceUrl);
  const analyzeAllowed = ent.canViewFullListing && !ent.loading;
  const fichaHref = listingDetailHref(listingId, returnTo);
  const cleanTitle = decodeListingTitle(title);
  const imgSrc = proxiedThumb(thumbnailUrl);
  const [thumbFailed, setThumbFailed] = useState(false);
  useEffect(() => setThumbFailed(false), [thumbnailUrl]);

  const effectiveSqm = resolveListingSqm(sqm, title);
  const displayRoi = summary?.roi.grossRoiPct ?? roi ?? null;
  const opportunity =
    summary?.opportunity ??
    computeOpportunityMetrics(
      {
        price,
        sqm: effectiveSqm,
        roi: displayRoi,
        sourcePortal,
        title: cleanTitle,
        sourceUrl: sourceUrl ?? undefined,
        scrapedAt,
        rentConfidence: summary?.roi.rentConfidence ?? null,
        yearBuilt: summary?.catastralYearBuilt ?? null,
      },
      summary
    );
  const score = opportunity.opportunityScore;

  return (
    <article
      onClick={onSelect}
      className={`flex cursor-pointer gap-4 overflow-hidden rounded-xl border bg-surface p-3 shadow-sm transition hover:shadow-md ${
        selected ? "border-lime ring-1 ring-lime/30/10" : "border-line/90"
      }`}
    >
      <div className="relative h-28 w-36 shrink-0 overflow-hidden rounded-lg bg-raised sm:h-32 sm:w-44">
        {imgSrc && !thumbFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgSrc}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setThumbFailed(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-deep to-void text-[10px] text-ink-muted/60">Sin foto</div>
        )}
        {score != null && (
          <span className="absolute right-1.5 top-1.5 rounded-full bg-raised px-2 py-0.5 text-[10px] font-bold text-white">
            {score}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {opportunity.sellerKind !== "unknown" && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                {SELLER_KIND_LABEL[opportunity.sellerKind]}
              </span>
            )}
            {opportunity.discountPct != null && opportunity.discountPct >= 5 && (
              <span className="text-[10px] font-semibold text-mint">
                −{Math.round(opportunity.discountPct)} % vs valoración
              </span>
            )}
            {summary?.priceDrop && summary.priceDrop.pct > 0 && (
              <span className="rounded bg-mint/12 px-1.5 py-0.5 text-[10px] font-bold text-mint">
                ↓ {summary.priceDrop.pct.toFixed(1)} %
              </span>
            )}
            {opportunity.renovationPotential && summary?.catastralYearBuilt != null && (
              <span className="rounded bg-raised px-1.5 py-0.5 text-[10px] font-bold text-lime">
                Reforma · {summary.catastralYearBuilt}
              </span>
            )}
          </div>
          <Link href={fichaHref} onClick={(e) => e.stopPropagation()} className="mt-1 block truncate text-sm font-semibold text-ink hover:underline">
            {cleanTitle}
          </Link>
          {city && <p className="truncate text-xs text-ink-muted">{decodeListingTitle(city)}</p>}
          {(bedrooms != null || bathrooms != null) && (
            <p className="text-[11px] text-ink-muted">
              {[bedrooms != null ? `${bedrooms} hab.` : null, bathrooms != null ? `${bathrooms} baños` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-lg font-bold tabular-nums text-ink">{price.toLocaleString("es-ES")} €</p>
            {opportunity.valuationMid != null && (
              <p className="text-xs tabular-nums text-mint">
                Valoración ≈ {opportunity.valuationMid.toLocaleString("es-ES")} €
              </p>
            )}
          </div>
          {displayRoi != null && (
            <p className="text-sm font-bold tabular-nums text-mint">{displayRoi.toFixed(1)} % bruto</p>
          )}
        </div>
      </div>

      <div className="hidden shrink-0 flex-col justify-center gap-2 sm:flex">
        {portalAllowed ? (
          <a
            href={sourceUrl!}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="btn-cta rounded-lg px-4 py-2 text-center text-xs font-black uppercase tracking-wide text-lime-ink transition"
          >
            Contactar
          </a>
        ) : !sourceUrl && ent.isPaid ? null : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openPaywall("portal_link");
            }}
            className="btn-cta rounded-lg px-4 py-2 text-center text-xs font-black uppercase tracking-wide text-lime-ink transition"
          >
            Contactar
          </button>
        )}
        {analyzeAllowed ? (
          <Link
            href={fichaHref}
            onClick={(e) => e.stopPropagation()}
            className="rounded-lg border border-line px-4 py-2 text-center text-xs font-semibold text-ink hover:bg-deep"
          >
            Analizar
          </Link>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openPaywall("listing_analyze");
            }}
            className="rounded-lg border border-line px-4 py-2 text-center text-xs font-semibold text-ink hover:bg-deep"
          >
            Analizar
          </button>
        )}
        {onCompareToggle && (
          <button
            type="button"
            aria-pressed={compareSelected}
            onClick={(e) => {
              e.stopPropagation();
              onCompareToggle();
            }}
            className={`rounded-lg px-4 py-2 text-center text-xs font-semibold ${
              compareSelected
                ? "bg-raised text-white"
                : "border border-line text-ink hover:bg-deep"
            }`}
          >
            {compareSelected ? "✓ Comparar" : "Comparar"}
          </button>
        )}
      </div>
    </article>
  );
}
