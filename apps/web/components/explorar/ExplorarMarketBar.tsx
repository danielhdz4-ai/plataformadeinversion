"use client";

import type { ReactNode } from "react";
import { SpainLocationSearch } from "@/components/location/SpainLocationSearch";
import type { GeocodeHit } from "@/lib/map/geocode-spain";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { SCAN_PORTALS } from "@/lib/scan/portal-options";
import { portalBadge } from "@/lib/portals";

type InventoryView = "grid" | "list";
type MapFocus = "split" | "fullscreen";

type Props = {
  locationQuery: string;
  onLocationQueryChange: (q: string) => void;
  onLocationPick: (hit: GeocodeHit) => void;
  activeCp: string | null;
  onClearCp: () => void;
  cpLoading: boolean;
  onRefreshZone?: () => void;
  filters: ScanRunFilters;
  onChange: (next: ScanRunFilters) => void;
  sort: ListingSort;
  onSortChange: (s: ListingSort) => void;
  inventoryView: InventoryView;
  onInventoryViewChange: (v: InventoryView) => void;
  mapFocus: MapFocus;
  onMapFocusChange: (m: MapFocus) => void;
  matchedCount: number;
  refineOpen: boolean;
  onRefineOpenChange: (open: boolean) => void;
  showIneLayer: boolean;
  onShowIneLayerChange: (v: boolean) => void;
  showRoiHeatmap: boolean;
  onShowRoiHeatmapChange: (v: boolean) => void;
  roiHeatmapStatus?: "off" | "zoom" | "loading" | "ok" | "empty" | "error" | "schema";
};

const PRICE_CAPS = [
  { label: "Sin tope", max: 2_000_000 },
  { label: "≤ 120 k€", max: 120_000 },
  { label: "≤ 200 k€", max: 200_000 },
  { label: "≤ 350 k€", max: 350_000 },
] as const;

export function ExplorarMarketBar({
  locationQuery,
  onLocationQueryChange,
  onLocationPick,
  activeCp,
  onClearCp,
  cpLoading,
  onRefreshZone,
  filters,
  onChange,
  sort,
  onSortChange,
  inventoryView,
  onInventoryViewChange,
  mapFocus,
  onMapFocusChange,
  matchedCount,
  refineOpen,
  onRefineOpenChange,
  showIneLayer,
  onShowIneLayerChange,
  showRoiHeatmap,
  onShowRoiHeatmapChange,
  roiHeatmapStatus = "off",
}: Props) {
  const priceCap =
    PRICE_CAPS.find((p) => p.max === (filters.priceMax ?? 2_000_000))?.max ?? filters.priceMax ?? 2_000_000;
  const beds = new Set(filters.allowedBedrooms ?? []);
  const portals = new Set(filters.sourcePortals ?? SCAN_PORTALS.map((p) => p.id));

  return (
    <div className="shrink-0 border-b border-line bg-raised/90 backdrop-blur-md">
      <div className="flex flex-col gap-3 px-4 py-3 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1 hidden text-mint sm:inline">Zona</span>
          <div className="min-w-[220px] flex-1 basis-[280px]">
            <SpainLocationSearch
              value={locationQuery}
              onChange={onLocationQueryChange}
              onPick={onLocationPick}
              placeholder="CP, municipio o barrio en España…"
              inputClassName="w-full rounded-xl border border-line bg-deep px-4 py-2.5 text-sm outline-none focus:border-mint/50"
            />
          </div>
          {activeCp && (
            <button
              type="button"
              onClick={onClearCp}
              className="rounded-full bg-void px-3 py-1.5 text-[11px] font-semibold text-white"
            >
              CP {activeCp} ×
            </button>
          )}
          {onRefreshZone && (
            <button
              type="button"
              disabled={cpLoading}
              onClick={onRefreshZone}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-deep disabled:opacity-50"
            >
              {cpLoading ? "Actualizando…" : "Actualizar zona"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1 text-ink-muted">Mercado</span>
          {PRICE_CAPS.map((p) => (
            <ToggleChip
              key={p.max}
              on={(filters.priceMax ?? 2_000_000) === p.max}
              onClick={() => onChange({ ...filters, priceMax: p.max, priceMin: filters.priceMin ?? 0 })}
            >
              {p.label}
            </ToggleChip>
          ))}
          <span className="mx-1 hidden h-4 w-px bg-line sm:inline" />
          {([1, 2, 3] as const).map((n) => (
            <ToggleChip
              key={n}
              on={beds.has(n)}
              onClick={() => {
                const next = new Set(beds);
                if (next.has(n)) next.delete(n);
                else next.add(n);
                onChange({
                  ...filters,
                  allowedBedrooms: next.size ? [...next].sort((a, b) => a - b) : undefined,
                });
              }}
            >
              {n}+ hab.
            </ToggleChip>
          ))}
          <button
            type="button"
            onClick={() => onRefineOpenChange(!refineOpen)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
              refineOpen
                ? "border-mint/50 bg-mint/15 text-mint"
                : "border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            Portales y m²
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-line bg-deep p-0.5 text-[11px]">
              {(
                [
                  ["split", "Mapa + listado"],
                  ["fullscreen", "Solo mapa"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onMapFocusChange(mode)}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    mapFocus === mode ? "bg-surface text-ink shadow-sm" : "text-ink-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {mapFocus === "split" && (
              <div className="flex rounded-lg border border-line bg-deep p-0.5 text-[11px]">
                {(
                  [
                    ["grid", "Mosaico"],
                    ["list", "Filas"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onInventoryViewChange(mode)}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      inventoryView === mode ? "bg-surface text-ink" : "text-ink-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <label className="flex items-center gap-1.5 text-[11px] text-ink-muted">
              Orden
              <select
                value={sort}
                onChange={(e) => onSortChange(e.target.value as ListingSort)}
                className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-ink"
              >
                <option value="price_asc">Precio ↑</option>
                <option value="price_desc">Precio ↓</option>
                <option value="sqm_desc">m² ↓</option>
                <option value="price_sqm_asc">€/m² ↑</option>
                <option value="newest">Más recientes</option>
                <option value="score_desc">Score (si hay)</option>
              </select>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-muted">
              <input
                type="checkbox"
                checked={showRoiHeatmap}
                onChange={(e) => onShowRoiHeatmapChange(e.target.checked)}
                className="accent-lime"
              />
              Heatmap ROI
              {showRoiHeatmap && roiHeatmapStatus === "zoom" ? " (acerca)" : ""}
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-muted">
              <input
                type="checkbox"
                checked={showIneLayer}
                onChange={(e) => onShowIneLayerChange(e.target.checked)}
                className="accent-violet-600"
              />
              Capa INE
            </label>
          </div>
          <span className="text-[11px] font-semibold tabular-nums text-ink">
            {cpLoading ? "…" : matchedCount.toLocaleString("es-ES")} en el mapa
          </span>
        </div>
      </div>

      {refineOpen && (
        <div className="border-t border-line bg-deep px-4 py-4 lg:px-8">
          <p className="eyebrow mb-3 text-ink-muted">Refinar inventario (no aplica descuento/score de oportunidades)</p>
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="mb-1 text-[10px] font-medium text-ink-muted">m² mín.</p>
              <input
                type="number"
                min={0}
                className="w-24 rounded-md border border-line bg-surface px-2 py-1 text-xs"
                value={filters.sqmMin ?? ""}
                placeholder="0"
                onChange={(e) =>
                  onChange({ ...filters, sqmMin: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <p className="mb-1 text-[10px] font-medium text-ink-muted">m² máx.</p>
              <input
                type="number"
                min={0}
                className="w-24 rounded-md border border-line bg-surface px-2 py-1 text-xs"
                value={filters.sqmMax ?? ""}
                placeholder="—"
                onChange={(e) =>
                  onChange({
                    ...filters,
                    sqmMax: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </div>
            <div className="min-w-[200px] flex-1">
              <p className="mb-2 text-[10px] font-medium text-ink-muted">Portales</p>
              <div className="flex flex-wrap gap-1.5">
                {SCAN_PORTALS.map((p) => {
                  const on = portals.has(p.id);
                  return (
                    <ToggleChip
                      key={p.id}
                      on={on}
                      onClick={() => {
                        const next = new Set(portals);
                        if (on) next.delete(p.id);
                        else next.add(p.id);
                        const all = SCAN_PORTALS.length;
                        onChange({
                          ...filters,
                          sourcePortals: next.size === all ? undefined : [...next],
                        });
                      }}
                    >
                      {portalBadge(p.id).name}
                    </ToggleChip>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToggleChip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
        on
          ? "border-mint/45 bg-mint/15 text-mint"
          : "border-line bg-surface text-ink-muted hover:border-ink/30 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}