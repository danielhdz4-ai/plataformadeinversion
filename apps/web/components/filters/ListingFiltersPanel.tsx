"use client";

import { RangeField } from "@/components/ui/RangeField";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { SCAN_PORTALS } from "@/lib/scan/portal-options";
import { portalBadge } from "@/lib/portals";
import { ALL_SELLER_KINDS } from "@/lib/listing/filter-opportunity";
import { SELLER_KIND_LABEL, type SellerKind } from "@/lib/listing/seller-kind";

export type ListingSort =
  | "roi_desc"
  | "price_asc"
  | "price_desc"
  | "sqm_desc"
  | "score_desc"
  | "discount_desc";

type Props = {
  filters: ScanRunFilters;
  onChange: (next: ScanRunFilters) => void;
  sort: ListingSort;
  onSortChange: (s: ListingSort) => void;
  showRoi?: boolean;
  matchedCount: number;
  totalCount: number;
  onReset?: () => void;
  compact?: boolean;
};

const chip = (active: boolean) =>
  `rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
    active
      ? "border-lime bg-lime-bright text-lime-ink"
      : "border-line bg-raised text-ink-muted hover:border-lime/40 hover:text-ink"
  }`;

const fieldLabel = "text-[11px] font-semibold text-ink-muted";

function toggleInList(list: number[] | undefined, n: number, on: boolean): number[] {
  const set = new Set(list ?? []);
  if (on) set.add(n);
  else set.delete(n);
  return [...set].sort((a, b) => a - b);
}

export function ListingFiltersPanel({
  filters,
  onChange,
  sort,
  onSortChange,
  showRoi = true,
  matchedCount,
  totalCount,
  onReset,
  compact = false,
}: Props) {
  const allowed = new Set(filters.allowedBedrooms ?? []);
  const plus4 = filters.bedroomsMinPlus === 4;
  const baths = new Set(filters.allowedBathrooms ?? []);
  const bathPlus4 = filters.bathroomsMinPlus === 4;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">
          Filtros{" "}
          <span className="tabular-nums text-ink-muted">
            {matchedCount === totalCount ? matchedCount : `${matchedCount} / ${totalCount}`}
          </span>
        </p>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-ink-muted">Orden</span>
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as ListingSort)}
            className="rounded-lg px-2 py-1 text-[11px] font-semibold"
          >
            <option value="score_desc">Mayor score</option>
            <option value="discount_desc">Mayor descuento</option>
            {showRoi && <option value="roi_desc">ROI ↓</option>}
            <option value="price_asc">Precio ↑</option>
            <option value="price_desc">Precio ↓</option>
            <option value="sqm_desc">m² ↓</option>
          </select>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] font-semibold text-ink-muted underline underline-offset-2 hover:text-lime"
            >
              Restablecer
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <>
          <RangeField
            label="Precio máx."
            value={filters.priceMax ?? 2_000_000}
            min={30_000}
            max={2_000_000}
            step={10_000}
            suffix=" €"
            onChange={(v) => onChange({ ...filters, priceMin: filters.priceMin ?? 0, priceMax: v })}
          />
          <RangeField
            label="Precio mín."
            value={filters.priceMin ?? 0}
            min={0}
            max={Math.min(2_000_000, filters.priceMax ?? 2_000_000)}
            step={10_000}
            suffix=" €"
            onChange={(v) => onChange({ ...filters, priceMin: v })}
          />
        </>
      )}

      {compact && (
        <div className="grid grid-cols-2 gap-2">
          <label className={fieldLabel}>
            Precio mín. €
            <input
              type="number"
              className="mt-1 w-full rounded-lg px-2 py-1.5 text-xs"
              value={filters.priceMin ?? 0}
              onChange={(e) => onChange({ ...filters, priceMin: Number(e.target.value) || 0 })}
            />
          </label>
          <label className={fieldLabel}>
            Precio máx. €
            <input
              type="number"
              className="mt-1 w-full rounded-lg px-2 py-1.5 text-xs"
              value={filters.priceMax ?? 2_000_000}
              onChange={(e) =>
                onChange({ ...filters, priceMax: Number(e.target.value) || 2_000_000 })
              }
            />
          </label>
        </div>
      )}

      <div>
        <p className={`mb-1.5 ${fieldLabel}`}>Habitaciones</p>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              [0, "Estudio"],
              [1, "1"],
              [2, "2"],
              [3, "3"],
              [4, "4+"],
            ] as const
          ).map(([n, label]) => {
            const on = n === 4 ? plus4 : allowed.has(n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => {
                  if (n === 4) {
                    onChange({ ...filters, bedroomsMinPlus: plus4 ? null : 4 });
                    return;
                  }
                  onChange({
                    ...filters,
                    allowedBedrooms: toggleInList(filters.allowedBedrooms, n, !on),
                  });
                }}
                className={chip(on)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <RangeField
          label="m² mín."
          value={filters.sqmMin ?? 0}
          min={0}
          max={300}
          step={5}
          suffix=" m²"
          onChange={(v) => onChange({ ...filters, sqmMin: v })}
        />
        <RangeField
          label="m² máx."
          value={filters.sqmMax ?? 500}
          min={20}
          max={600}
          step={5}
          suffix=" m²"
          onChange={(v) => onChange({ ...filters, sqmMax: v })}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className={fieldLabel}>
          Descuento mín. %
          <input
            type="number"
            min={0}
            max={80}
            step={5}
            className="mt-1 w-full rounded-lg px-2 py-1.5 text-xs"
            value={filters.minDiscountPct ?? 0}
            onChange={(e) =>
              onChange({ ...filters, minDiscountPct: Number(e.target.value) || 0 })
            }
          />
        </label>
        <label className={fieldLabel}>
          Score mín.
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            className="mt-1 w-full rounded-lg px-2 py-1.5 text-xs"
            value={filters.minOpportunityScore ?? 0}
            onChange={(e) =>
              onChange({ ...filters, minOpportunityScore: Number(e.target.value) || 0 })
            }
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={chip(false)} onClick={() => onChange({ ...filters, priceMax: 200_000 })}>
          ≤ 200 k€
        </button>
        <button
          type="button"
          className={chip(false)}
          onClick={() => onChange({ ...filters, minRoiGross: 6, onlyWithRoi: true })}
        >
          ROI ≥ 6 %
        </button>
        <button
          type="button"
          className={chip(false)}
          onClick={() =>
            onChange({ ...filters, minDiscountPct: 15, minOpportunityScore: 60, maxScrapedAgeDays: 30 })
          }
        >
          Chollos tipo radar
        </button>
        <button
          type="button"
          className={chip(false)}
          onClick={() => onChange({ ...filters, priceMin: 80_000, priceMax: 350_000, sqmMin: 45 })}
        >
          Familiar 80–350 k
        </button>
      </div>

      <div>
        <p className={`mb-1.5 ${fieldLabel}`}>Vendedor</p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SELLER_KINDS.map((k) => {
            const active = filters.sellerKinds?.includes(k) ?? false;
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  const cur = filters.sellerKinds ?? [];
                  const next = active ? cur.filter((x) => x !== k) : [...cur, k];
                  onChange({ ...filters, sellerKinds: next.length ? next : undefined });
                }}
                className={chip(active)}
              >
                {SELLER_KIND_LABEL[k as SellerKind]}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className={`mb-1.5 ${fieldLabel}`}>Antigüedad</p>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              [0, "Cualquiera"],
              [14, "≤ 14 d"],
              [30, "≤ 30 d"],
              [90, "≤ 90 d"],
            ] as const
          ).map(([days, label]) => {
            const on =
              (filters.maxScrapedAgeDays ?? 0) === days ||
              (days === 0 && (filters.maxScrapedAgeDays == null || filters.maxScrapedAgeDays === 0));
            return (
              <button
                key={label}
                type="button"
                onClick={() => onChange({ ...filters, maxScrapedAgeDays: days === 0 ? null : days })}
                className={chip(on)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {showRoi && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-end gap-3">
            <RangeField
              label="ROI bruto mín."
              value={filters.minRoiGross ?? 0}
              min={0}
              max={15}
              step={0.5}
              suffix=" %"
              onChange={(v) => onChange({ ...filters, minRoiGross: v })}
            />
            <label className="flex cursor-pointer items-center gap-1.5 pb-1 text-[11px] font-semibold text-ink">
              <input
                type="checkbox"
                checked={filters.onlyWithRoi === true}
                onChange={(e) => onChange({ ...filters, onlyWithRoi: e.target.checked })}
                className="h-3.5 w-3.5"
              />
              Solo con ROI
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["", "Cualquier conf."],
                ["medium", "Conf. media+"],
                ["high", "Solo alta"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => onChange({ ...filters, rentConfidenceMin: val === "" ? null : val })}
                className={chip((filters.rentConfidenceMin ?? "") === val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className={fieldLabel}>Portales</p>
          <button
            type="button"
            onClick={() => onChange({ ...filters, sourcePortals: undefined })}
            className="text-[10px] font-semibold text-ink-muted underline underline-offset-2 hover:text-lime"
          >
            Todos
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SCAN_PORTALS.map((p) => {
            const allIds = SCAN_PORTALS.map((x) => x.id);
            const activeList = filters.sourcePortals?.length ? filters.sourcePortals : allIds;
            const active = activeList.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  // «Todos» = sin restricción (undefined), no la lista explícita:
                  // así un portal sin inventario no bloquea el filtro.
                  if (active && activeList.length === allIds.length) {
                    onChange({ ...filters, sourcePortals: allIds.filter((id) => id !== p.id) });
                    return;
                  }
                  const next = active ? activeList.filter((id) => id !== p.id) : [...activeList, p.id];
                  if (next.length === 0 || next.length === allIds.length) {
                    onChange({ ...filters, sourcePortals: undefined });
                    return;
                  }
                  onChange({ ...filters, sourcePortals: next });
                }}
                className={chip(active)}
              >
                {portalBadge(p.id).name}
              </button>
            );
          })}
        </div>
      </div>

      <details className="text-[11px] text-ink-muted">
        <summary className="cursor-pointer font-semibold text-ink-muted hover:text-ink">Baños</summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {([1, 2, 3, 4] as const).map((n) => {
            const on = n === 4 ? bathPlus4 : baths.has(n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => {
                  if (n === 4) {
                    onChange({ ...filters, bathroomsMinPlus: bathPlus4 ? null : 4 });
                    return;
                  }
                  onChange({
                    ...filters,
                    allowedBathrooms: toggleInList(filters.allowedBathrooms, n, !on),
                  });
                }}
                className={chip(on)}
              >
                {n === 4 ? "4+" : n}
              </button>
            );
          })}
        </div>
      </details>
    </div>
  );
}
