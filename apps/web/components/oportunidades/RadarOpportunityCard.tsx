"use client";

import { decodeListingTitle } from "@/lib/decode-html";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { resolveOpportunityMetricsForUi } from "@/lib/listing/resolve-opportunity-metrics";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { SELLER_KIND_LABEL } from "@/lib/listing/seller-kind";
import { listingDetailHref } from "@/lib/listing/return-navigation";
import { listingOrigin, LISTING_ORIGIN_LABEL, LISTING_ORIGIN_CLASS } from "@/lib/listing/listing-origin";
import { valuationDiscountCopy } from "@/lib/listing/valuation-copy";
import { SaveListingButton } from "@/components/listings/SaveListingButton";
import { formatScrapedAgeEs } from "@/lib/listing/opportunity-metrics";
import { computeDealNumbers, fmtEur } from "@/lib/listing/deal-numbers";
import { itpPctFromPostalCode } from "@/lib/marketing/resolve-listing-itp-pct";
import { usePaywallModal } from "@/components/platform/PaywallModalProvider";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { ListingThumbnailImg } from "@/components/listings/ListingThumbnailImg";
import Link from "next/link";

export type RadarOpportunityCardProps = {
  listingId: string;
  title: string;
  city?: string | null;
  postalCode?: string | null;
  price: number;
  sourcePortal?: string | null;
  thumbnailUrl?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqm?: number | null;
  roi?: number | null;
  rentEst?: number | null;
  sourceUrl?: string | null;
  scrapedAt?: string | null;
  summary?: ListingSummary | null;
  selected?: boolean;
  onSelect?: () => void;
  returnTo?: string | null;
  /** Posición en el feed: escalona la animación de entrada. */
  index?: number | null;
  compareSelected?: boolean;
  onCompareToggle?: () => void;
  /** Plan Gratis: ficha opaca para incentivar upgrade. */
  teaserLocked?: boolean;
  /** Score/descuento del API (motor v2); evita recálculo legacy en cliente. */
  feedOpportunityScore?: number | null;
  feedDiscountPct?: number | null;
  feedValuationMid?: number | null;
  feedEngineV2?: boolean;
  feedDiscountVerified?: boolean;
  feedNeedsReview?: boolean;
  feedDataConfidence?: string | null;
  /** Oportunidades (score inversión) vs Chollos (score precio/reforma). */
  scoreMode?: "opportunity" | "chollos";
  cholloScore?: number | null;
};

export function RadarOpportunityCard({
  listingId,
  title,
  city,
  postalCode,
  price,
  sourcePortal,
  thumbnailUrl,
  bedrooms,
  bathrooms,
  sqm,
  roi,
  rentEst,
  sourceUrl,
  scrapedAt,
  summary,
  selected,
  onSelect,
  returnTo,
  index = null,
  compareSelected = false,
  onCompareToggle,
  teaserLocked = false,
  feedOpportunityScore,
  feedDiscountPct,
  feedValuationMid,
  feedEngineV2,
  feedDiscountVerified,
  feedNeedsReview,
  feedDataConfidence,
  scoreMode = "opportunity",
  cholloScore = null,
}: RadarOpportunityCardProps) {
  const ent = useEntitlements();
  const { openPaywall } = usePaywallModal();
  const fichaHref = listingDetailHref(listingId, returnTo);
  const portalAllowed = ent.canViewSourcePortal && Boolean(sourceUrl);
  const entitlementsPending = ent.loading;
  const analyzeAllowed = ent.canViewFullListing;
  const cleanTitle = decodeListingTitle(title);
  const effectiveSqm = resolveListingSqm(sqm, title);
  const feedRent =
    rentEst != null && Number.isFinite(rentEst) ? rentEst : null;
  const displayRoiEarly =
    roi != null && Number.isFinite(roi) ? roi : summary?.roi.grossRoiPct ?? null;
  const displayRent =
    feedRent ??
    summary?.roi.rentEstMonthly ??
    (displayRoiEarly != null && price >= 28_000
      ? Math.round((price * displayRoiEarly) / 100 / 12)
      : null);
  const displayRoi =
    roi != null && Number.isFinite(roi)
      ? roi
      : summary?.roi.grossRoiPct != null && Number.isFinite(summary.roi.grossRoiPct)
        ? summary.roi.grossRoiPct
        : null;
  const opportunity = resolveOpportunityMetricsForUi(
    {
      price,
      sqm: effectiveSqm,
      roi: displayRoi,
      sourcePortal,
      title: cleanTitle,
      sourceUrl: sourceUrl ?? undefined,
      scrapedAt,
      rentConfidence: summary?.roi.rentConfidence ?? null,
      opportunity_score: feedOpportunityScore,
      opportunity_discount_pct: feedDiscountPct,
      opportunity_valuation_mid: feedValuationMid,
      opportunity_computed_at:
        feedOpportunityScore != null || feedDiscountPct != null ? "feed" : null,
    },
    summary,
    {
      displayRoi,
      engineV2: feedEngineV2,
      discountVerified: feedDiscountVerified,
      needsReview: feedNeedsReview,
      dataConfidence: feedDataConfidence ?? null,
    }
  );

  const score = opportunity.opportunityScore;
  const ringScore =
    scoreMode === "chollos"
      ? cholloScore != null &&
        cholloScore > 12 &&
        feedDiscountPct != null &&
        feedDiscountPct >= 5
        ? cholloScore
        : null
      : score != null && score !== 12
        ? score
        : null;
  const scoreRingLabel = scoreMode === "chollos" ? "Score chollo" : "score";
  let engineBadge: string | null = null;
  if (scoreMode === "opportunity") {
    if (opportunity.engineV2 && opportunity.discountVerified) {
      engineBadge = "Ganga verificada";
    } else if (opportunity.needsReview) {
      engineBadge = "Por revisar";
    } else if (
      opportunity.discountPct != null &&
      opportunity.discountPct >= 5 &&
      !opportunity.discountVerified
    ) {
      engineBadge = "Descuento estimado";
    } else if (
      opportunity.engineV2 &&
      (opportunity.dataConfidence === "A" || opportunity.dataConfidence === "B")
    ) {
      engineBadge = "Dato fiable";
    }
  }
  const isNew = opportunity.scrapedAgeDays != null && opportunity.scrapedAgeDays <= 7;
  const isRecent = !isNew && opportunity.scrapedAgeDays != null && opportunity.scrapedAgeDays <= 21;
  const ageLabel = formatScrapedAgeEs(opportunity.scrapedAgeDays);
  const origin = listingOrigin(scrapedAt);
  const valuationLine = summary
    ? valuationDiscountCopy(opportunity.discountPct, opportunity.valuationConfidence)
    : null;
  const isAuction = opportunity.sellerKind === "auction";
  const itpFallback = summary == null ? itpPctFromPostalCode(postalCode) : undefined;
  const deal = computeDealNumbers({
    price,
    taxPct: summary?.roi.purchaseTaxPct ?? itpFallback,
    taxAmount: summary?.roi.purchaseTaxAmount,
    rentMonthly: displayRent ?? summary?.roi.rentEstMonthly ?? null,
    cashInvested: summary?.roi.totalCashInvested,
  });

  const specParts: string[] = [];
  if (effectiveSqm != null) specParts.push(`${effectiveSqm} m²`);
  if (bedrooms != null) specParts.push(`${bedrooms} hab.`);
  if (bathrooms != null) specParts.push(`${bathrooms} baño${bathrooms === 1 ? "" : "s"}`);

  const scoreRing =
    ringScore == null
      ? ""
      : ringScore >= 75
        ? "from-emerald-500 to-emerald-700"
        : ringScore >= 55
          ? "from-amber-400 to-amber-600"
          : "from-neutral-500 to-neutral-700";

  const cardDiscountRounded =
    opportunity.discountPct != null && opportunity.discountPct > 3
      ? Math.round(opportunity.discountPct)
      : null;

  return (
    <article
      data-listing-id={listingId}
      onClick={onSelect}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            }
          : undefined
      }
      className={`brasa-card brasa-rise group flex flex-col overflow-hidden ${
        selected ? "!border-lime ring-1 ring-lime/40" : ""
      } ${onSelect ? "cursor-pointer" : ""}`}
      style={index != null ? { animationDelay: `${Math.min(index, 16) * 45}ms` } : undefined}
    >
      <div className="relative aspect-[5/4] w-full shrink-0 overflow-hidden bg-deep">
        <ListingThumbnailImg
          listingId={listingId}
          thumbnailUrl={thumbnailUrl}
          className={`h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06] ${
            teaserLocked ? "scale-105 blur-md brightness-75" : ""
          }`}
        />
        {teaserLocked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-void/55 px-4 text-center backdrop-blur-[2px]">
            <span className="rounded-full border border-lime/40 bg-void/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-lime">
              Plus
            </span>
            <p className="text-xs font-semibold text-ink">Oportunidad bloqueada</p>
            <p className="text-[11px] text-ink-muted">Desbloquea contacto, análisis y enlace al portal</p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/35 to-transparent p-3 pb-8">
          <div className="flex flex-wrap gap-1.5">
            {opportunity.sellerKind !== "unknown" && (
              <span className="rounded-md bg-raised px-2 py-0.5 text-[10px] font-semibold text-ink shadow-sm backdrop-blur-sm">
                {SELLER_KIND_LABEL[opportunity.sellerKind]}
              </span>
            )}
            {isNew && (
              <span className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink shadow-sm">
                Nueva
              </span>
            )}
            {isRecent && (
              <span className="rounded-md bg-raised px-2 py-0.5 text-[10px] font-medium text-ink-muted shadow-sm">
                Reciente
              </span>
            )}
          </div>
        </div>

        {ringScore != null && scoreRing && (
          <div
            className={`pointer-events-none absolute -right-0.5 top-3 flex h-[3.25rem] w-[3.25rem] flex-col items-center justify-center rounded-full bg-gradient-to-br ${scoreRing} text-white shadow-lg ring-[3px] ring-white`}
          >
            <span
              data-testid="card-score"
              data-score-mode={scoreMode}
              className="text-[15px] font-bold leading-none tabular-nums tracking-tight"
            >
              {ringScore}
            </span>
            <span className="text-[8px] font-medium uppercase leading-none opacity-90 text-center px-0.5">
              {scoreRingLabel}
            </span>
          </div>
        )}

        <div className="pointer-events-auto absolute bottom-3 left-3 z-10 flex items-center gap-2">
          <SaveListingButton listingId={listingId} compact className="!rounded-full !bg-raised !shadow-md backdrop-blur-sm" />
          {onCompareToggle && (
            <button
              type="button"
              aria-pressed={compareSelected}
              aria-label="Comparar"
              title="Añadir al comparador"
              onClick={(e) => {
                e.stopPropagation();
                onCompareToggle();
              }}
              className={`rounded-full px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide shadow-md backdrop-blur-sm transition ${
                compareSelected ? "bg-lime text-lime-ink" : "bg-raised text-ink-muted hover:bg-surface"
              }`}
            >
              {compareSelected ? "✓ Comparar" : "Comparar"}
            </button>
          )}
        </div>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3 ${teaserLocked ? "select-none" : ""}`}
      >
        <Link
          href={teaserLocked ? "/app/premium?plan=starter" : fichaHref}
          onClick={(e) => {
            if (teaserLocked) {
              e.preventDefault();
              e.stopPropagation();
              openPaywall("showcase_teaser");
              return;
            }
            e.preventDefault();
            onSelect?.();
          }}
          className={`line-clamp-2 text-[13px] font-semibold leading-snug text-ink transition hover:text-lime ${
            teaserLocked ? "blur-[3px]" : ""
          }`}
        >
          {cleanTitle}
        </Link>
        {engineBadge && !teaserLocked ? (
          <p className="mt-1">
            <span
              className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                opportunity.discountVerified
                  ? "bg-emerald-500/15 text-emerald-700"
                  : "bg-amber-500/15 text-amber-800"
              }`}
            >
              {engineBadge}
            </span>
          </p>
        ) : null}
        {(city || ageLabel) && (
          <p
            className={`mt-1 flex flex-wrap items-center gap-1.5 truncate text-xs text-ink-muted ${
              teaserLocked ? "blur-[3px]" : ""
            }`}
          >
            <span className="truncate">
              {[city ? decodeListingTitle(city) : null, ageLabel ? ageLabel.replace(/^·\s*/, "") : null]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${LISTING_ORIGIN_CLASS[origin]}`}
            >
              {LISTING_ORIGIN_LABEL[origin]}
            </span>
          </p>
        )}
          {specParts.length > 0 && (
            <p className="mt-1.5 text-[11px] font-medium text-ink-muted">{specParts.join(" · ")}</p>
          )}
          {opportunity.renovationPotential && summary?.catastralYearBuilt != null && (
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-raised/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-lime-500">
              Reforma · {summary.catastralYearBuilt}
            </p>
          )}

        <div className={`mt-3 ${teaserLocked ? "blur-[4px]" : ""}`}>
          <p className="text-[22px] font-extrabold leading-none tabular-nums tracking-tight text-ink">
            {price.toLocaleString("es-ES")} €
          </p>
          {deal && (
            <p className="mt-1.5 text-[11px] tabular-nums text-ink-muted">
              Coste real <span className="font-semibold text-ink">{fmtEur(deal.totalCost)}</span>
              {deal.netYieldPct != null ? ` · neta ${deal.netYieldPct.toFixed(1)} %` : ""}
            </p>
          )}
          {summary?.priceDrop && summary.priceDrop.pct > 0 && (
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-mint/10 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-mint">
              ↓ {summary.priceDrop.pct.toFixed(1)} % · {fmtEur(summary.priceDrop.from)} → {fmtEur(summary.priceDrop.to)}
            </p>
          )}
        </div>

        {opportunity.valuationMid != null && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-line bg-deep px-3 py-2">
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-muted">
                Valoración
                {summary?.notary?.esEstimado ? " · est." : ""}
              </p>
              <p className="truncate text-sm font-bold tabular-nums text-ink">
                {opportunity.valuationMid.toLocaleString("es-ES")} €
              </p>
              {summary?.notary && (
                <p className="truncate text-[9px] text-ink-muted/80">
                  Notariado {summary.notary.period ?? "—"} · CP {summary.postalCode ?? "—"} ·{" "}
                  {summary.notary.operationsCount != null ? `${summary.notary.operationsCount} ops` : "sin ops"}
                  {summary.pricePerSqm != null ? ` · ${Math.round(summary.pricePerSqm).toLocaleString("es-ES")} €/m²` : ""}
                </p>
              )}
            </div>
            {cardDiscountRounded != null && (
              <span
                data-testid="card-discount-pct"
                data-discount-pct={cardDiscountRounded}
                className="shrink-0 rounded-md bg-lime px-2 py-1 text-[11px] font-extrabold tabular-nums text-lime-ink"
              >
                −{cardDiscountRounded} %
              </span>
            )}
          </div>
        )}

        {valuationLine && (
          <p className="mt-2 text-[11px] leading-snug text-ink-muted">{valuationLine}</p>
        )}

        {displayRoi != null && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            Rentabilidad{" "}
            <span
              className="tabular-nums text-mint"
              data-testid="card-roi-pct"
              data-roi-pct={displayRoi.toFixed(2)}
            >
              {displayRoi.toLocaleString("es-ES", { maximumFractionDigits: 1 })} %
            </span>
            {displayRent != null && displayRent >= 150 && (
              <span
                className="ml-1 tabular-nums font-semibold text-ink-muted"
                data-testid="card-rent-eur"
                data-rent-eur={String(Math.round(displayRent))}
              >
                · {Math.round(displayRent).toLocaleString("es-ES")} €/mes
              </span>
            )}
          </p>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
          {teaserLocked ? (
            <Link
              href="/app/premium?plan=starter"
              onClick={(e) => e.stopPropagation()}
              className="btn-cta col-span-2 rounded-xl py-2.5 text-center text-xs font-black uppercase tracking-wide text-lime-ink"
            >
              Suscríbete para verla ya
            </Link>
          ) : entitlementsPending ? (
            <span className="btn-cta rounded-xl py-2.5 text-center text-xs font-black uppercase tracking-wide text-lime-ink/60">
              …
            </span>
          ) : portalAllowed ? (
            <a
              href={sourceUrl!}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="btn-cta rounded-xl py-2.5 text-center text-xs font-black uppercase tracking-wide text-lime-ink transition"
            >
              {isAuction ? "Pujar" : "Contactar"}
            </a>
          ) : sourceUrl && ent.isPaid ? (
            <span className="rounded-xl border border-line py-2.5 text-center text-xs text-ink-muted/70">
              Sin enlace
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPaywall("portal_link");
              }}
              className="btn-cta rounded-xl py-2.5 text-center text-xs font-black uppercase tracking-wide text-lime-ink transition"
            >
              {isAuction ? "Pujar" : "Contactar"}
            </button>
          )}
          {!teaserLocked &&
            (entitlementsPending ? (
              <span className="rounded-xl border border-line py-2.5 text-center text-xs font-semibold text-ink-muted">
                Analizar…
              </span>
            ) : analyzeAllowed ? (
              <Link
                href={fichaHref}
                onClick={(e) => e.stopPropagation()}
                className="rounded-xl border border-line py-2.5 text-center text-xs font-semibold text-ink transition hover:border-lime/60 hover:text-lime"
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
                className="rounded-xl border border-line py-2.5 text-center text-xs font-semibold text-ink transition hover:border-lime/60 hover:text-lime"
              >
                Analizar
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}
