"use client";

import type { RadarOpportunityCardProps } from "@/components/oportunidades/RadarOpportunityCard";
import { ListingGallery } from "@/components/listings/ListingGallery";
import { decodeListingTitle } from "@/lib/decode-html";
import { computeOpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { portalBadge } from "@/lib/portals";
import { SELLER_KIND_LABEL } from "@/lib/listing/seller-kind";
import { listingDetailHref } from "@/lib/listing/return-navigation";
import Link from "next/link";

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
  } = props;

  const fichaHref = listingDetailHref(listingId, returnTo);
  const portal = portalBadge(sourcePortal);
  const cleanTitle = decodeListingTitle(title);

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
      },
      summary
    );
  const score = opportunity.opportunityScore;
  const specs = [
    effectiveSqm != null ? `${effectiveSqm} m²` : null,
    bedrooms != null ? `${bedrooms} hab.` : null,
    bathrooms != null ? `${bathrooms} baños` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      onClick={onSelect}
      className={`brasa-card group/card flex cursor-pointer gap-3.5 overflow-hidden p-2.5 transition ${
        selected ? "border-lime/70 ring-1 ring-lime/25" : ""
      }`}
    >
      <div className="relative w-32 shrink-0 overflow-hidden rounded-xl sm:w-40">
        <ListingGallery
          images={[thumbnailUrl]}
          alt={cleanTitle}
          sourcePortal={sourcePortal}
          heightClass="h-full min-h-[104px]"
          showThumbDots={false}
        />
        {score != null && (
          <span className="absolute right-1.5 top-1.5 rounded-full bg-lime-bright px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-lime-ink">
            {Math.round(score)}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="rounded-full border border-line px-1.5 py-px text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              {portal.name}
            </span>
            {opportunity.sellerKind !== "unknown" && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                {SELLER_KIND_LABEL[opportunity.sellerKind]}
              </span>
            )}
            {opportunity.discountPct != null && opportunity.discountPct >= 5 && (
              <span className="text-[10px] font-bold tabular-nums text-lime">
                −{Math.round(opportunity.discountPct)} % vs valoración
              </span>
            )}
          </div>
          <Link
            href={fichaHref}
            onClick={(e) => e.stopPropagation()}
            className="mt-1 block truncate text-sm font-semibold capitalize text-ink transition hover:text-lime"
          >
            {cleanTitle}
          </Link>
          <p className="truncate text-xs text-ink-muted">
            {[city ? decodeListingTitle(city) : null, specs].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="mt-1.5 flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-base font-extrabold tabular-nums text-ink">
              {price.toLocaleString("es-ES")} €
            </p>
            {opportunity.valuationMid != null && (
              <p className="text-[11px] tabular-nums text-ink-muted">
                Valoración ≈ {opportunity.valuationMid.toLocaleString("es-ES")} €
              </p>
            )}
          </div>
          {displayRoi != null && (
            <span className="rounded-full bg-lime/12 px-2 py-0.5 text-[11px] font-bold tabular-nums text-lime">
              {displayRoi.toFixed(1)} % bruto
            </span>
          )}
        </div>
      </div>

      <div className="hidden shrink-0 flex-col justify-center gap-2 pr-1 sm:flex">
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="rounded-full bg-lime-bright px-4 py-2 text-center text-xs font-bold text-lime-ink transition hover:brightness-105"
          >
            Contactar
          </a>
        ) : null}
        <Link
          href={fichaHref}
          onClick={(e) => e.stopPropagation()}
          className="rounded-full border border-line px-4 py-2 text-center text-xs font-semibold text-ink transition hover:border-lime/60 hover:text-lime"
        >
          Analizar
        </Link>
      </div>
    </article>
  );
}
