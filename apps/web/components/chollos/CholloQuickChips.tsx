"use client";

import type { CholloStrategy } from "@/lib/chollos/chollos-qualify";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";

type Props = {
  filters: ScanRunFilters;
  onChange: (next: ScanRunFilters) => void;
  strategy: CholloStrategy;
  onStrategyChange: (s: CholloStrategy) => void;
};

const PRICE_CHIPS: { label: string; priceMin: number; priceMax: number }[] = [
  { label: "Todo España · hasta 150 k€", priceMin: 15_000, priceMax: 150_000 },
  { label: "≤ 60 k€", priceMin: 15_000, priceMax: 60_000 },
  { label: "60–90 k€", priceMin: 60_000, priceMax: 90_000 },
  { label: "90–120 k€", priceMin: 90_000, priceMax: 120_000 },
];

const STRATEGY_CHIPS: { id: CholloStrategy; label: string; hint: string }[] = [
  { id: "any", label: "Todo", hint: "Alquiler o reforma" },
  { id: "rent", label: "Alquilar", hint: "Prioriza ROI" },
  { id: "flip", label: "Reformar y vender", hint: "Ticket bajo" },
];

export function CholloQuickChips({ filters, onChange, strategy, onStrategyChange }: Props) {
  return (
    <div className="flex flex-col gap-2 border-b border-line bg-deep/60 px-4 py-3 lg:px-8">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
          Precio
        </span>
        {PRICE_CHIPS.map((chip) => {
          const active =
            filters.priceMax === chip.priceMax && (filters.priceMin ?? 15_000) === chip.priceMin;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  priceMin: chip.priceMin,
                  priceMax: chip.priceMax,
                })
              }
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                active
                  ? "border-lime/50 bg-lime/15 text-lime"
                  : "border-line bg-surface text-ink-muted hover:border-ink/25 hover:text-ink"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
          Objetivo
        </span>
        {STRATEGY_CHIPS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            title={chip.hint}
            onClick={() => onStrategyChange(chip.id)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              strategy === chip.id
                ? "border-mint/50 bg-mint/15 text-mint"
                : "border-line bg-surface text-ink-muted hover:border-ink/25 hover:text-ink"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}