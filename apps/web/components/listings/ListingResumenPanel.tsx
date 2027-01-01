"use client";

import { ListingAiAnalysisBlock } from "@/components/listings/ListingAiAnalysisBlock";
import { ccaaFromPostalCode } from "@/lib/spain/ccaa-from-postal";
import { MetricDetailModal } from "@/components/listings/MetricDetailModal";
import { NotariadoPortalPanel } from "@/components/notariado/NotariadoPortalPanel";
import { MetricCard, MetricRow, MetricSection } from "@/components/ui/MetricCard";
import { InvestmentPerspectivePanel } from "@/components/listings/InvestmentPerspectivePanel";
import { dealNumbersFromSummary } from "@/lib/listing/deal-numbers";
import {
  formatOfficialMetricValue,
  officialSourceLabel,
  shouldShowOfficialMetricRow,
} from "@/lib/listing/format-official-metric";
import type { ListingSummary } from "@/lib/listing/summary-types";

import Link from "next/link";
import { useState } from "react";

type DetailModal = "roi" | "trend" | "neighborhood" | "notary" | "barrio" | "inmueble" | null;

function fmt(n: number, d = 0) {
  return n.toLocaleString("es-ES", { maximumFractionDigits: d });
}

/** Pasos 1..5 de la última serie, para sparkline rápido. */
function tail(points: { x: string; y: number }[], n = 8) {
  return points.slice(Math.max(0, points.length - n));
}

export function ListingResumenPanel({
  summary,
  listingId,
  embedded = false,
  showAi = true,
}: {
  summary: ListingSummary;
  listingId: string;
  /** Tarjeta premium (footer ligero) */
  embedded?: boolean;
  showAi?: boolean;
}) {
  const { roi, comparables, roomRent, notary, neighborhood, officialMarket, serpavi, priceEvolution, postalCode } =
    summary;
  const visibleOfficialMarket = officialMarket.filter((o) =>
    shouldShowOfficialMetricRow(o.source, o.metrics as Record<string, unknown>, o.period)
  );
  const deal = dealNumbersFromSummary(summary, roi.purchasePrice);

  const saleLast = priceEvolution.saleM2[priceEvolution.saleM2.length - 1]?.y;
  const rentLast = priceEvolution.rentM2[priceEvolution.rentM2.length - 1]?.y;
  const priceTrendLabel = postalCode
    ? `CP ${postalCode} (indicativo, notariado)`
    : "Mercado local (indicativo)";

  const [detailModal, setDetailModal] = useState<DetailModal>(null);

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            Inversión y mercado
          </h3>
          {!embedded && (
            <Link
              href={`/app/listings/${listingId}`}
              className="text-xs font-semibold text-lime hover:underline"
            >
              Ficha completa →
            </Link>
          )}
        </div>

        {summary.investmentPerspective && (
          <InvestmentPerspectivePanel perspective={summary.investmentPerspective} compact={embedded} />
        )}

        {showAi && !embedded && (
          <ListingAiAnalysisBlock
            listingId={listingId}
            compact
            rulePerspective={summary.investmentPerspective ?? undefined}
          />
        )}

        {/* ── Cifras de cabecera: mismo formato para todo ── */}
        <div className="grid grid-cols-2 gap-2.5">
          <MetricCard
            label="Renta estimada"
            value={roomRent?.totalEstimateMonthly != null ? fmt(roomRent.totalEstimateMonthly) : roi.rentEstMonthly != null ? fmt(roi.rentEstMonthly) : "—"}
            unit="€/mes"
            size="lg"
            sub={
              roi.rentConfidence
                ? `Confianza ${roi.rentConfidence === "high" ? "alta" : roi.rentConfidence === "medium" ? "media" : "baja"}`
                : null
            }
            note={`${roi.comparablesCount} comparables · ${roomRent ? "habitaciones" : "piso entero"}`}
            onOpen={() => setDetailModal("roi")}
          />
          <MetricCard
            label="ROI bruto"
            value={roi.grossRoiPct != null ? roi.grossRoiPct.toFixed(2) : "—"}
            unit="%"
            size="lg"
            delta={deal.netYieldPct != null ? `neta ${deal.netYieldPct.toFixed(1)} %` : null}
            deltaTone="good"
            sub="Sobre coste real"
            series={tail(priceEvolution.rentM2)}
            onOpen={() => setDetailModal("roi")}
          />
          <MetricCard
            label="Coste real"
            value={fmt(deal.totalCost)}
            unit="€"
            sub={`Incluye ITP ${deal.taxPct.toFixed(1)} % y cierre`}
            onOpen={() => setDetailModal("roi")}
          />
          <MetricCard
            label="Compras en 12 m"
            value={notary?.operationsCount != null ? fmt(notary.operationsCount) : "—"}
            unit=""
            sub={notary?.period ? `Notariado · ${notary.period}` : "Sin dato notarial"}
            onOpen={() => setDetailModal("notary")}
          />
        </div>

        {/* ── Inversión ── */}
        <MetricSection title="Estimación de inversión" hint="Toca una fila para ver el cálculo">
          <MetricRow
            label="Precio de compra"
            value={`${fmt(roi.purchasePrice)} €`}
            onOpen={() => setDetailModal("roi")}
          />
          <MetricRow
            label={`Impuestos de compra (${roi.purchaseTaxPct} %)`}
            value={`${fmt(roi.purchaseTaxAmount)} €`}
            onOpen={() => setDetailModal("roi")}
          />
          <MetricRow
            label="Efectivo total invertido"
            value={`${fmt(roi.totalCashInvested)} €`}
            strong
            onOpen={() => setDetailModal("roi")}
          />
          <MetricRow
            label="Rentabilidad neta (82 % renta)"
            value={deal.netYieldPct != null ? `${deal.netYieldPct.toFixed(2)} %` : "—"}
            strong
            tone="good"
            onOpen={() => setDetailModal("roi")}
          />
          <div className="pt-2">
            <Link
              href={`/app/calculator?price=${Math.round(roi.purchasePrice)}&rent=${Math.round(roi.rentEstMonthly ?? 0)}${ccaaFromPostalCode(postalCode) ? `&ccaa=${encodeURIComponent(ccaaFromPostalCode(postalCode)!)}` : ""}`}
              className="text-[11px] font-semibold text-lime hover:underline"
            >
              Calculadora completa: hipoteca, IBI, cash-on-cash, flip, Airbnb →
            </Link>
          </div>
        </MetricSection>

        {/* ── Evolución ── */}
        <MetricSection
          title={`Evolución · ${priceTrendLabel}`}
          action={
            <button
              type="button"
              onClick={() => setDetailModal("trend")}
              className="text-[11px] font-semibold text-lime hover:underline"
            >
              Ver detalle →
            </button>
          }
        >
          {priceEvolution.displayable !== false &&
          (priceEvolution.saleM2.length >= 2 || priceEvolution.rentM2.length >= 2) ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <MetricCard
                label="Venta €/m²"
                value={saleLast != null ? fmt(saleLast) : "—"}
                unit="€/m²"
                size="sm"
                delta={priceEvolution.saleM2.length >= 2 ? `${priceEvolution.saleChangePct.toFixed(1)} %` : null}
                deltaTone={priceEvolution.saleChangePct >= 0 ? "good" : "bad"}
                series={priceEvolution.saleM2}
                onOpen={() => setDetailModal("trend")}
              />
              <MetricCard
                label="Alquiler €/m²"
                value={rentLast != null ? rentLast.toFixed(1) : "—"}
                unit="€/m²·mes"
                size="sm"
                delta={priceEvolution.rentM2.length >= 2 ? `${priceEvolution.rentChangePct.toFixed(1)} %` : null}
                deltaTone={priceEvolution.rentChangePct >= 0 ? "good" : "bad"}
                series={priceEvolution.rentM2}
                onOpen={() => setDetailModal("trend")}
              />
            </div>
          ) : (
            <p className="py-3 text-[12px] text-ink-muted">
              Sin serie histórica para este CP. Se mostrará al sincronizar el notariado.
            </p>
          )}
        </MetricSection>

        {/* ── Barrio ── */}
        {neighborhood.listingPriceM2 != null && neighborhood.cpAvgPriceM2 != null && (
          <MetricSection title="Posición en el barrio">
            <div className="grid gap-2 sm:grid-cols-2">
              <MetricCard
                label="Este inmueble"
                value={fmt(neighborhood.listingPriceM2)}
                unit="€/m²"
                size="sm"
                delta={
                  neighborhood.vsCpPct != null ? `${neighborhood.vsCpPct > 0 ? "+" : ""}${neighborhood.vsCpPct.toFixed(1)} %` : null
                }
                deltaTone={(neighborhood.vsCpPct ?? 0) <= 0 ? "good" : "bad"}
                sub="vs media del CP"
                onOpen={() => setDetailModal("barrio")}
              />
              <MetricCard
                label="Media del CP"
                value={fmt(neighborhood.cpAvgPriceM2)}
                unit="€/m²"
                size="sm"
                sub={postalCode ? `CP ${postalCode}` : "Provincia"}
                onOpen={() => setDetailModal("barrio")}
              />
            </div>
          </MetricSection>
        )}

        {/* ── Habitaciones ── */}
        {roomRent && (
          <MetricSection title="Alquiler por habitaciones">
            <MetricRow
              label="Estimación agresiva"
              value={`${fmt(roomRent.estimatePerRoom ?? 0)} €/hab`}
              hint={`${roomRent.bedrooms} habitaciones · ${fmt(roomRent.totalEstimateMonthly ?? 0)} €/mes`}
            />
            <MetricRow
              label="Escenario conservador"
              value={`${fmt(roomRent.conservativePerRoom ?? 0)} €/hab`}
              tone="muted"
            />
          </MetricSection>
        )}

        {serpavi && (
          <MetricSection
            title="SERPAVI — alquiler declarado (municipio)"
            hint={`${serpavi.municipalityName} · año ${serpavi.period}`}
          >
            <MetricRow
              label="Mediana €/m²/mes (contratos IRPF)"
              value={`${fmt(serpavi.rentM2Month, 2)} €/m²`}
              hint="Fuente: MIVAU VDP001 · vivienda colectiva"
            />
            <MetricRow
              label="Renta mediana (m² municipal)"
              value={`${fmt(serpavi.rentMonthlyMedianEur)} €/mes`}
              hint={`Superficie mediana ${fmt(serpavi.surfaceMedianM2)} m²`}
            />
            {serpavi.vsEstimatedRentPct != null && (
              <MetricRow
                label="Tu estimación vs SERPAVI"
                value={`${serpavi.vsEstimatedRentPct > 0 ? "+" : ""}${fmt(serpavi.vsEstimatedRentPct, 1)} %`}
                hint="€/m² del anuncio frente a mediana municipal declarada"
              />
            )}
            {(serpavi.rentM2P25 != null || serpavi.rentM2P75 != null) && (
              <MetricRow
                label="Rango P25–P75 (€/m²)"
                value={
                  serpavi.rentM2P25 != null && serpavi.rentM2P75 != null
                    ? `${fmt(serpavi.rentM2P25, 2)} – ${fmt(serpavi.rentM2P75, 2)} €/m²`
                    : "—"
                }
              />
            )}
          </MetricSection>
        )}

        {/* ── Comparables ── */}
        <MetricSection
          title={roomRent ? "Alquiler piso entero (referencia)" : "Comparables de alquiler (500 m)"}
          hint={
            comparables.length
              ? `${comparables.length} en zona · pisos.com cuando hay stock`
              : "Referencia de mercado en la zona"
          }
        >
          {comparables.length === 0 ? (
            <>
              <MetricRow
                label="Renta estimada"
                value={
                  roi.rentEstMonthly != null
                    ? `${fmt(roi.rentEstMonthly)} €/mes`
                    : roomRent?.totalEstimateMonthly != null
                      ? `${fmt(roomRent.totalEstimateMonthly)} €/mes`
                      : "—"
                }
                strong
              />
              {rentLast != null && (
                <MetricRow
                  label="Alquiler €/m² (CP)"
                  value={`${rentLast.toFixed(2)} €/m²·mes`}
                  hint={priceTrendLabel}
                />
              )}
              {serpavi?.rentM2Month != null && (
                <MetricRow
                  label="Mediana municipal (SERPAVI)"
                  value={`${fmt(serpavi.rentM2Month, 2)} €/m²·mes`}
                  hint={serpavi.period ? `Contratos ${serpavi.period}` : undefined}
                />
              )}
              {visibleOfficialMarket.slice(0, 1).map((o) => (
                <MetricRow
                  key={`${o.source}-${o.period}-rent-ref`}
                  label={officialSourceLabel(o.source)}
                  value={formatOfficialMetricValue(o.source, o.metrics as Record<string, unknown>)}
                  hint={`Periodo ${o.period}`}
                />
              ))}
            </>
          ) : (
            <>
              {comparables.map((c) =>
                c.sourceUrl ? (
                  <a
                    key={c.id}
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-start justify-between gap-3 border-b border-line/60 py-2 text-left last:border-0 hover:border-lime/40"
                  >
                    <span className="min-w-0">
                      <span className="block text-[12px] font-semibold text-ink group-hover:text-lime">
                        {c.title ?? "Alquiler"}
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-snug text-ink-muted/70">
                        {Math.round(c.distanceM)} m ·{" "}
                        {c.sqm != null ? `${Math.round(c.sqm)} m²` : "s/d"}
                        {c.sourcePortal === "pisos_com" ? " · pisos.com" : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink group-hover:text-lime">
                      {fmt(c.price)} €/mes
                    </span>
                  </a>
                ) : (
                  <MetricRow
                    key={c.id}
                    label={c.title ?? "Alquiler"}
                    value={`${fmt(c.price)} €/mes`}
                    hint={`${Math.round(c.distanceM)} m · ${c.sqm != null ? `${Math.round(c.sqm)} m²` : "s/d"}`}
                  />
                )
              )}
              {comparables.some((c) => c.sourceUrl) && (
                <ul className="mt-2 space-y-1.5 border-t border-line/50 pt-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                    Enlaces alquiler
                  </p>
                  {comparables
                    .filter((c) => c.sourceUrl)
                    .map((c) => (
                      <li key={`link-${c.id}`}>
                        <a
                          href={c.sourceUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-lime underline-offset-2 hover:underline"
                        >
                          {c.sourcePortal === "pisos_com" ? "pisos.com" : "Anuncio"} · {fmt(c.price)}{" "}
                          €/mes
                          {c.title ? ` — ${c.title.length > 48 ? `${c.title.slice(0, 48)}…` : c.title}` : ""}
                        </a>
                      </li>
                    ))}
                </ul>
              )}
            </>
          )}
        </MetricSection>

        {/* ── Notariado ── */}
        {notary?.portal ? (
          <div role="presentation" onClick={() => setDetailModal("notary")}>
            <NotariadoPortalPanel portal={notary.portal} />
          </div>
        ) : (
          notary && (
            <MetricSection
              title={`Mercado notarial${postalCode ? ` · CP ${postalCode}` : ""}`}
              action={
                <button
                  type="button"
                  onClick={() => setDetailModal("notary")}
                  className="text-[11px] font-semibold text-lime hover:underline"
                >
                  Detalle →
                </button>
              }
            >
              <MetricRow label="Precio medio por m²" value={notary.priceM2 != null ? `${fmt(notary.priceM2)} €` : "—"} />
              <MetricRow label="Precio medio de venta" value={notary.avgPrice != null ? `${fmt(notary.avgPrice)} €` : "—"} />
              <MetricRow label="Superficie media" value={notary.avgSurface != null ? `${fmt(notary.avgSurface)} m²` : "—"} />
              <MetricRow label="Compraventas" value={notary.operationsCount != null ? String(notary.operationsCount) : "—"} />
              {notary.period && (
                <p className="pt-2 text-[10px] text-ink-muted/70">
                  Periodo {notary.period} · Notariado{notary.esEstimado ? " (est.)" : ""}
                </p>
              )}
            </MetricSection>
          )
        )}

        {/* ── Índices oficiales ── */}
        {visibleOfficialMarket.length > 0 && (
          <MetricSection title="Datos oficiales (provincia)">
            {visibleOfficialMarket.map((o) => {
              const m = o.metrics as Record<string, unknown>;
              return (
                <MetricRow
                  key={`${o.source}-${o.period}`}
                  label={officialSourceLabel(o.source)}
                  hint={`Periodo ${o.period} · Ministerio / INE / Registradores`}
                  value={formatOfficialMetricValue(o.source, m)}
                />
              );
            })}
          </MetricSection>
        )}

        {/* ── Demografía ── */}
        {!("note" in summary.demographics) &&
          (summary.demographics.population != null ||
            summary.demographics.meanNetIncomeEur != null ||
            summary.demographics.tertiaryEducationPct != null ||
            summary.demographics.unemploymentPct != null) && (
        <MetricSection title="Entorno (INE)">
            <>
              <div className="grid grid-cols-2 gap-2 pb-1">
                <MetricCard
                  label="Población"
                  value={summary.demographics.population != null ? fmt(summary.demographics.population) : "—"}
                  size="sm"
                />
                <MetricCard
                  label="Renta neta media"
                  value={summary.demographics.meanNetIncomeEur != null ? fmt(summary.demographics.meanNetIncomeEur) : "—"}
                  unit="€"
                  size="sm"
                />
                <MetricCard
                  label="Educación superior"
                  value={
                    summary.demographics.tertiaryEducationPct != null
                      ? fmt(summary.demographics.tertiaryEducationPct, 1)
                      : "—"
                  }
                  unit="%"
                  size="sm"
                />
                <MetricCard
                  label="Paro"
                  value={
                    summary.demographics.unemploymentPct != null ? fmt(summary.demographics.unemploymentPct, 1) : "—"
                  }
                  unit="%"
                  size="sm"
                  deltaTone="bad"
                />
              </div>
              <p className="text-[10px] text-ink-muted/70">
                Sección {summary.demographics.cusec}
                {summary.demographics.sectionName ? ` · ${summary.demographics.sectionName}` : ""}
                {summary.demographics.metricsYear ? ` · ${summary.demographics.metricsYear}` : ""}
                {summary.demographics.sourceUrl && (
                  <>
                    {" · "}
                    <a href={summary.demographics.sourceUrl} className="underline" target="_blank" rel="noreferrer">
                      INE
                    </a>
                  </>
                )}
              </p>
            </>
        </MetricSection>
        )}

        {/* ── Desarrollos / lugares ── */}
        {summary.localDevelopments.length > 0 && (
          <MetricSection title="Desarrollos locales (referencia)">
            {summary.localDevelopments.map((d) => (
              <MetricRow
                key={d.title}
                label={d.title}
                hint={`${d.category} · ${d.year} — ${d.description}`}
                value=""
              />
            ))}
          </MetricSection>
        )}

      </div>

      <MetricDetailModal
        open={detailModal === "roi"}
        title="Estimación de inversión"
        subtitle="Cash, impuestos y rentabilidad"
        onClose={() => setDetailModal(null)}
      >
        <div className="space-y-1">
          <MetricRow
            label="Alquiler estimado"
            value={roi.rentEstMonthly != null ? `${fmt(roi.rentEstMonthly)} €/mes` : "—"}
          />
          <MetricRow label="Precio de compra" value={`${fmt(roi.purchasePrice)} €`} />
          <MetricRow label={`Impuestos (${roi.purchaseTaxPct} %)`} value={`${fmt(roi.purchaseTaxAmount)} €`} />
          <MetricRow label="Gastos de cierre" value={`${fmt(deal.closingCosts)} €`} />
          <MetricRow label="Coste real de la operación" value={`${fmt(deal.totalCost)} €`} strong />
          <MetricRow label="Efectivo total invertido" value={`${fmt(roi.totalCashInvested)} €`} strong />
          <MetricRow
            label="ROI bruto"
            value={roi.grossRoiPct != null ? `${roi.grossRoiPct.toFixed(2)} %` : "—"}
            strong
            tone="good"
          />
          <MetricRow
            label="Rentabilidad neta"
            value={deal.netYieldPct != null ? `${deal.netYieldPct.toFixed(2)} %` : "—"}
            strong
            tone="good"
          />
        </div>
        <Link
          href={`/app/calculator?price=${Math.round(roi.purchasePrice)}&rent=${Math.round(roi.rentEstMonthly ?? 0)}${ccaaFromPostalCode(postalCode) ? `&ccaa=${encodeURIComponent(ccaaFromPostalCode(postalCode)!)}` : ""}`}
          className="mt-4 inline-flex rounded-full bg-lime px-4 py-2 text-xs font-bold text-lime-ink"
        >
          Abrir calculadora
        </Link>
      </MetricDetailModal>

      <MetricDetailModal
        open={detailModal === "trend"}
        title="Evolución de precios"
        subtitle={priceTrendLabel}
        onClose={() => setDetailModal(null)}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <MetricCard
            label="Venta €/m²"
            value={saleLast != null ? fmt(saleLast) : "—"}
            unit="€/m²"
            delta={priceEvolution.saleM2.length >= 2 ? `${priceEvolution.saleChangePct.toFixed(1)} %` : null}
            series={priceEvolution.saleM2}
          />
          <MetricCard
            label="Alquiler €/m²·mes"
            value={rentLast != null ? rentLast.toFixed(1) : "—"}
            delta={priceEvolution.rentM2.length >= 2 ? `${priceEvolution.rentChangePct.toFixed(1)} %` : null}
            series={priceEvolution.rentM2}
          />
        </div>
        <p className="mt-3 text-[11px] text-ink-muted">
          {priceEvolution.sourceLabel ?? "Serie basada en estadísticas del CP."}
        </p>
      </MetricDetailModal>

      <MetricDetailModal
        open={detailModal === "neighborhood" || detailModal === "barrio"}
        title="Posición vs media del CP"
        onClose={() => setDetailModal(null)}
      >
        {neighborhood.listingPriceM2 != null && neighborhood.cpAvgPriceM2 != null && (
          <div className="grid gap-2 sm:grid-cols-2">
            <MetricCard
              label="Este inmueble"
              value={fmt(neighborhood.listingPriceM2)}
              unit="€/m²"
              delta={
                neighborhood.vsCpPct != null
                  ? `${neighborhood.vsCpPct > 0 ? "+" : ""}${neighborhood.vsCpPct.toFixed(1)} %`
                  : null
              }
              deltaTone={(neighborhood.vsCpPct ?? 0) <= 0 ? "good" : "bad"}
            />
            <MetricCard label="Media del CP" value={fmt(neighborhood.cpAvgPriceM2)} unit="€/m²" />
          </div>
        )}
      </MetricDetailModal>

      <MetricDetailModal
        open={detailModal === "notary"}
        title="Mercado notarial"
        subtitle={postalCode ? `CP ${postalCode}` : undefined}
        onClose={() => setDetailModal(null)}
      >
        {notary?.portal ? (
          <NotariadoPortalPanel portal={notary.portal} />
        ) : notary ? (
          <div className="space-y-1">
            <MetricRow label="Precio medio por m²" value={notary.priceM2 != null ? `${fmt(notary.priceM2)} €` : "—"} />
            <MetricRow label="Precio medio de venta" value={notary.avgPrice != null ? `${fmt(notary.avgPrice)} €` : "—"} />
            <MetricRow label="Superficie media" value={notary.avgSurface != null ? `${fmt(notary.avgSurface)} m²` : "—"} />
            <MetricRow label="Compraventas" value={notary.operationsCount != null ? String(notary.operationsCount) : "—"} />
          </div>
        ) : (
          <p className="text-[12px] text-ink-muted">Sin datos notariales para esta zona.</p>
        )}
      </MetricDetailModal>
    </>
  );
}
