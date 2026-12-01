"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { SpainLocationSearch } from "@/components/location/SpainLocationSearch";
import type { GeocodeHit } from "@/lib/map/geocode-spain";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { explorarHrefFromFilters, scanNuevoHrefFromFilters } from "@/lib/filters/url-sync";
import { saveZoneWatch } from "@/lib/zone/zone-watches.client";
import { ALL_SELLER_KINDS } from "@/lib/listing/filter-opportunity";
import { SELLER_KIND_LABEL, type SellerKind } from "@/lib/listing/seller-kind";
import { SavedViewsMenu } from "@/components/oportunidades/SavedViewsMenu";
import { activeFilterChips } from "@/lib/filters/active-chips";
import type { SavedView } from "@/lib/filters/saved-views";
import { SCAN_PORTALS } from "@/lib/scan/portal-options";

type ViewMode = "grid" | "list" | "map";

type Props = {
  filters: ScanRunFilters;
  onChange: (next: ScanRunFilters) => void;
  sort: ListingSort;
  onSortChange: (s: ListingSort) => void;
  viewMode: ViewMode;
  onViewModeChange: (m: ViewMode) => void;
  locationQuery: string;
  onLocationQueryChange: (q: string) => void;
  onLocationPick: (hit: GeocodeHit) => void;
  activeCp: string | null;
  onClearCp: () => void;
  matchedCount: number;
  catalogTotal: number;
  loading?: boolean;
  zoneImporting?: boolean;
  onRefreshZone?: () => void;
  advancedOpen: boolean;
  onAdvancedOpenChange: (open: boolean) => void;
  onReset: () => void;
  zoneLabel?: string | null;
  zoneCpNote?: string | null;
  onApplyView?: (v: SavedView) => void;
  onExport?: () => void;
  canExport?: boolean;
  /** Etiqueta del contador (p. ej. «ventas» en Explorar). */
  matchedLabel?: string;
  /** Oculta el enlace «Mapa explorar» (ya estás en Explorar). */
  hideExplorarLink?: boolean;
  /** Oculta el total del catálogo (p. ej. nacional); solo muestra el recuento filtrado. */
  hideCatalogTotal?: boolean;
};

function SelectPill({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex shrink-0 items-center gap-1.5 rounded-sm border border-line bg-surface px-3 py-1.5 text-[11px] text-ink-muted">
      <span className="hidden font-medium text-ink-muted sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-[7rem] cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-ink outline-none focus:ring-0"
      >
        {children}
      </select>
    </label>
  );
}

export function OpportunityFeedToolbar({
  filters,
  onChange,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
  locationQuery,
  onLocationQueryChange,
  onLocationPick,
  activeCp,
  onClearCp,
  matchedCount,
  catalogTotal,
  loading,
  zoneImporting,
  onRefreshZone,
  advancedOpen,
  onAdvancedOpenChange,
  onReset,
  zoneLabel,
  zoneCpNote,
  onApplyView,
  onExport,
  canExport = true,
  matchedLabel = "oportunidades",
  hideExplorarLink = false,
  hideCatalogTotal = false,
}: Props) {
  const [watchSaved, setWatchSaved] = useState(false);
  const discountVal =
    filters.minDiscountPct == null || filters.minDiscountPct === 0
      ? "any"
      : String(filters.minDiscountPct);
  const roiVal =
    filters.minRoiGross == null || filters.minRoiGross === 0 ? "any" : String(filters.minRoiGross);
  const scoreVal =
    filters.minOpportunityScore == null || filters.minOpportunityScore === 0
      ? "any"
      : String(filters.minOpportunityScore);
  const priceVal =
    filters.priceMax == null || filters.priceMax >= 2_000_000
      ? "any"
      : String(filters.priceMax);
  const ageVal =
    filters.maxScrapedAgeDays == null || filters.maxScrapedAgeDays === 0
      ? "any"
      : String(filters.maxScrapedAgeDays);

  const chips = activeFilterChips(filters);
  const sellerVal = filters.sellerKinds?.length === 1 ? filters.sellerKinds[0] : "any";

  return (
    <div className="shrink-0 border-b border-line/80 bg-raised backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 lg:px-8">
        <div className="min-w-[200px] flex-1 basis-[240px]">
          <SpainLocationSearch
            value={locationQuery}
            onChange={onLocationQueryChange}
            onPick={onLocationPick}
            placeholder="Provincia, comarca, municipio, CP…"
            inputClassName="w-full rounded-sm border border-line bg-deep px-4 py-2 text-sm outline-none focus:border-ink/60"
          />
        </div>

        <SelectPill
          label="Descuento"
          value={discountVal}
          onChange={(v) =>
            onChange({ ...filters, minDiscountPct: v === "any" ? 0 : Number(v) })
          }
        >
          <option value="any">Cualquiera</option>
          <option value="5">≥ 5 %</option>
          <option value="10">≥ 10 %</option>
          <option value="15">≥ 15 %</option>
          <option value="20">≥ 20 %</option>
        </SelectPill>

        <SelectPill
          label="Rentab."
          value={roiVal}
          onChange={(v) =>
            onChange({
              ...filters,
              minRoiGross: v === "any" ? 0 : Number(v),
              onlyWithRoi: v !== "any",
            })
          }
        >
          <option value="any">Cualquiera</option>
          <option value="5">≥ 5 %</option>
          <option value="6">≥ 6 %</option>
          <option value="8">≥ 8 %</option>
          <option value="10">≥ 10 %</option>
          <option value="12">≥ 12 %</option>
        </SelectPill>

        <SelectPill
          label="Vendedor"
          value={sellerVal}
          onChange={(v) =>
            onChange({
              ...filters,
              sellerKinds: v === "any" ? undefined : [v as SellerKind],
            })
          }
        >
          <option value="any">Todos</option>
          {ALL_SELLER_KINDS.map((k) => (
            <option key={k} value={k}>
              {SELLER_KIND_LABEL[k as SellerKind]}
            </option>
          ))}
        </SelectPill>

        <SelectPill
          label="Precio"
          value={priceVal}
          onChange={(v) =>
            onChange({
              ...filters,
              priceMax: v === "any" ? 2_000_000 : Number(v),
            })
          }
        >
          <option value="any">Sin tope</option>
          <option value="150000">≤ 150 k€</option>
          <option value="200000">≤ 200 k€</option>
          <option value="350000">≤ 350 k€</option>
          <option value="500000">≤ 500 k€</option>
        </SelectPill>

        <SelectPill
          label="Score"
          value={scoreVal}
          onChange={(v) =>
            onChange({ ...filters, minOpportunityScore: v === "any" ? 0 : Number(v) })
          }
        >
          <option value="any">Cualquiera</option>
          <option value="50">≥ 50</option>
          <option value="60">≥ 60</option>
          <option value="70">≥ 70</option>
          <option value="80">≥ 80</option>
        </SelectPill>

        <SelectPill
          label="Novedad"
          value={ageVal}
          onChange={(v) =>
            onChange({
              ...filters,
              maxScrapedAgeDays: v === "any" ? null : Number(v),
            })
          }
        >
          <option value="any">Cualquier fecha</option>
          <option value="14">≤ 14 días</option>
          <option value="30">≤ 30 días</option>
          <option value="90">≤ 90 días</option>
        </SelectPill>

        <button
          type="button"
          onClick={() => onAdvancedOpenChange(!advancedOpen)}
          className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
            advancedOpen
              ? "border-lime bg-void text-white"
              : "border-line bg-surface text-ink-muted hover:bg-deep"
          }`}
        >
          Más filtros
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 lg:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-line bg-deep p-0.5 text-[11px]">
            {(
              [
                ["grid", "Grid"],
                ["list", "Listado"],
                ["map", "Mapa"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange(mode)}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  viewMode === mode ? "bg-surface text-ink shadow-sm" : "text-ink-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            Orden
            <select
              value={sort}
              onChange={(e) => onSortChange(e.target.value as ListingSort)}
              className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-ink"
            >
              <option value="score_desc">Mayor score</option>
              <option value="discount_desc">Mayor descuento</option>
              <option value="roi_desc">Mayor rentabilidad</option>
              <option value="price_asc">Precio ↑</option>
              <option value="price_desc">Precio ↓</option>
              <option value="sqm_desc">m² ↓</option>
              <option value="newest">Más recientes</option>
              <option value="price_sqm_asc">€/m² ↑</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {activeCp && (
            <button
              type="button"
              onClick={onClearCp}
              className="rounded-full bg-void px-2.5 py-1 font-medium text-white"
            >
              CP {activeCp} ×
            </button>
          )}
          <span className="font-semibold tabular-nums text-ink">
            {loading ? "…" : matchedCount.toLocaleString("es-ES")}
            {!loading && !hideCatalogTotal && catalogTotal > matchedCount && (
              <span className="font-normal text-ink-muted"> / {catalogTotal}</span>
            )}{" "}
            {matchedLabel}
          </span>
          {zoneCpNote && (
            <span className="rounded-full bg-raised px-2.5 py-1 text-[10px] font-medium text-ink-muted">
              {zoneCpNote}
            </span>
          )}
          {zoneImporting && (
            <span className="rounded-full bg-raised px-2.5 py-1 text-[10px] font-medium text-lime">
              Importando portales en la zona…
            </span>
          )}
          {onRefreshZone && (
            <button
              type="button"
              onClick={onRefreshZone}
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-[10px] font-semibold text-ink hover:bg-deep"
            >
              Scrape profundo
            </button>
          )}
          {onApplyView && (
            <SavedViewsMenu filters={filters} sort={sort} viewMode={viewMode} onApply={onApplyView} />
          )}
          {onExport && canExport && (
            <button
              type="button"
              onClick={onExport}
              disabled={matchedCount === 0}
              className="rounded-sm border border-line px-3 py-1.5 text-[11px] font-medium text-ink transition hover:border-ink/50 disabled:opacity-40"
            >
              Exportar CSV
            </button>
          )}
          {onExport && !canExport && (
            <Link
              href="/app/premium?plan=starter"
              className="rounded-sm border border-line px-3 py-1.5 text-[11px] font-medium text-ink-muted hover:border-lime/40 hover:text-lime"
            >
              Exportar (planes de pago)
            </Link>
          )}
          <button type="button" onClick={onReset} className="text-ink-muted underline hover:text-ink">
            Limpiar filtros
          </button>
          {activeCp && !hideExplorarLink && (
            <Link
              href={explorarHrefFromFilters(filters, { cp: activeCp })}
              className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink hover:bg-deep"
            >
              Mapa explorar
            </Link>
          )}
          {activeCp && (
            <button
              type="button"
              onClick={() => {
                saveZoneWatch({
                  postalCode: activeCp,
                  label: zoneLabel,
                  filters,
                });
                setWatchSaved(true);
                window.setTimeout(() => setWatchSaved(false), 2500);
              }}
              className="rounded-full border border-mint/35 bg-mint/10 px-3 py-1 font-medium text-mint hover:bg-mint/10"
            >
              {watchSaved ? "Zona guardada" : "Guardar zona"}
            </button>
          )}
          <Link
            href={scanNuevoHrefFromFilters(filters, { cp: activeCp, notifyEmail: true })}
            className="rounded-full border border-lime/35 bg-lime/10 px-3 py-1 font-medium text-lime hover:bg-lime/10"
          >
            Crear alerta
          </Link>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2 lg:px-8" aria-label="Filtros activos">
          <span className="eyebrow mr-1">Filtros activos</span>
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onChange(c.clear(filters))}
              aria-label={`Quitar filtro: ${c.label}`}
              className="chip chip-active"
            >
              {c.label}
              <span aria-hidden>×</span>
            </button>
          ))}
        </div>
      )}

      {advancedOpen && (
        <div className="border-t border-line bg-deep px-4 py-4 lg:px-8">
          <AdvancedFiltersRow filters={filters} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className="chip" data-active={on}>
      {children}
    </button>
  );
}

function NumField({
  label,
  value,
  onChange,
  step = 1,
  width = "w-28",
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  width?: string;
}) {
  return (
    <label className="block">
      <span className="eyebrow mb-1 block">{label}</span>
      <input
        type="number"
        min={0}
        step={step}
        className={`${width} px-2.5 py-1.5 text-xs`}
        value={value || ""}
        placeholder="—"
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
    </label>
  );
}

function toggleNum(list: number[] | undefined, n: number): number[] {
  const set = new Set(list ?? []);
  if (set.has(n)) set.delete(n);
  else set.add(n);
  return [...set].sort((a, b) => a - b);
}

function toggleStr(list: string[] | undefined, id: string): string[] | undefined {
  const set = new Set(list ?? []);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  return set.size ? [...set] : undefined;
}

function AdvancedFiltersRow({
  filters,
  onChange,
}: {
  filters: ScanRunFilters;
  onChange: (next: ScanRunFilters) => void;
}) {
  const allowed = new Set(filters.allowedBedrooms ?? []);
  const plus4 = filters.bedroomsMinPlus === 4;
  const baths = new Set(filters.allowedBathrooms ?? []);
  const bathPlus = filters.bathroomsMinPlus === 4;
  const portals = new Set(filters.sourcePortals ?? []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow mr-1">Filtros rápidos</span>
        <Chip on={false} onClick={() => onChange({ ...filters, minDiscountPct: 12, minOpportunityScore: 58, maxScrapedAgeDays: 30 })}>
          Chollos del radar
        </Chip>
        <Chip on={false} onClick={() => onChange({ ...filters, minRoiGross: 8, onlyWithRoi: true })}>
          ROI ≥ 8 %
        </Chip>
        <Chip on={false} onClick={() => onChange({ ...filters, sellerKinds: ["bank"] })}>
          Pisos de banco
        </Chip>
        <Chip on={false} onClick={() => onChange({ ...filters, priceMin: 0, priceMax: 120_000 })}>
          Hasta 120 k€
        </Chip>
        <Chip on={false} onClick={() => onChange({ ...filters, allowedBedrooms: [3], bedroomsMinPlus: 4, sqmMin: 70 })}>
          Familiares (3+ hab.)
        </Chip>
      </div>

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="eyebrow mb-1.5">Precio (€)</p>
          <div className="flex gap-2">
            <NumField label="Mín." value={filters.priceMin ?? 0} step={5000} onChange={(n) => onChange({ ...filters, priceMin: n })} />
            <NumField
              label="Máx."
              value={filters.priceMax != null && filters.priceMax < 2_000_000 ? filters.priceMax : 0}
              step={5000}
              onChange={(n) => onChange({ ...filters, priceMax: n > 0 ? n : 2_000_000 })}
            />
          </div>
        </div>
        <div>
          <p className="eyebrow mb-1.5">Superficie (m²)</p>
          <div className="flex gap-2">
            <NumField label="Mín." value={filters.sqmMin ?? 0} width="w-24" onChange={(n) => onChange({ ...filters, sqmMin: n })} />
            <NumField
              label="Máx."
              value={filters.sqmMax != null && filters.sqmMax < 500 ? filters.sqmMax : 0}
              width="w-24"
              onChange={(n) => onChange({ ...filters, sqmMax: n > 0 ? n : 500 })}
            />
          </div>
        </div>
        <div>
          <p className="eyebrow mb-1.5">Habitaciones</p>
          <div className="flex flex-wrap gap-1.5">
            {([[0, "Estudio"], [1, "1"], [2, "2"], [3, "3"]] as const).map(([n, label]) => (
              <Chip key={n} on={allowed.has(n)} onClick={() => onChange({ ...filters, allowedBedrooms: toggleNum(filters.allowedBedrooms, n) })}>
                {label}
              </Chip>
            ))}
            <Chip on={plus4} onClick={() => onChange({ ...filters, bedroomsMinPlus: plus4 ? null : 4 })}>
              4+
            </Chip>
          </div>
        </div>
        <div>
          <p className="eyebrow mb-1.5">Baños</p>
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3].map((n) => (
              <Chip key={n} on={baths.has(n)} onClick={() => onChange({ ...filters, allowedBathrooms: toggleNum(filters.allowedBathrooms, n) })}>
                {n}
              </Chip>
            ))}
            <Chip on={bathPlus} onClick={() => onChange({ ...filters, bathroomsMinPlus: bathPlus ? null : 4 })}>
              4+
            </Chip>
          </div>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[2fr_1fr]">
        <div>
          <p className="eyebrow mb-1.5">Portales</p>
          <div className="flex flex-wrap gap-1.5">
            {SCAN_PORTALS.map((p) => (
              <Chip key={p.id} on={portals.has(p.id)} onClick={() => onChange({ ...filters, sourcePortals: toggleStr(filters.sourcePortals, p.id) })}>
                {p.label}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <p className="eyebrow mb-1.5">Fiabilidad del alquiler estimado</p>
          <div className="flex flex-wrap gap-1.5">
            <Chip on={!filters.rentConfidenceMin} onClick={() => onChange({ ...filters, rentConfidenceMin: null })}>
              Cualquiera
            </Chip>
            <Chip on={filters.rentConfidenceMin === "medium"} onClick={() => onChange({ ...filters, rentConfidenceMin: "medium" })}>
              Media o alta
            </Chip>
            <Chip on={filters.rentConfidenceMin === "high"} onClick={() => onChange({ ...filters, rentConfidenceMin: "high" })}>
              Solo alta
            </Chip>
          </div>
        </div>
      </div>
    </div>
  );
}
