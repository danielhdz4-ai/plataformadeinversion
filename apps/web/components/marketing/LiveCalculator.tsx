"use client";

import { calculateBuyToLet } from "@pi/roi-engine";
import { useId, useMemo, useState } from "react";
import { DataTable } from "@/components/ui/DataTable";
import { FramedModule } from "@/components/ui/FramedModule";
import { SectionShell } from "@/components/ui/SectionShell";
import {
  DEFAULT_ITP_PCT,
  ITP_BY_CCAA,
  closingCosts,
} from "@/lib/marketing/itp";
import { cn } from "@/lib/ui/cn";
import { formatEur, formatPct } from "@/lib/ui/format";
import { Disclaimer } from "./Disclaimer";
import { Reveal } from "./Reveal";

/** Misma provisión de gastos que usa la plataforma (IBI, comunidad, seguro, mantenimiento, vacíos). */
const EXPENSE_RATIO = 0.18;

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step: number;
  suffix: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-[var(--ds-mute)]">
          {label}
        </label>
        <div className="flex items-baseline gap-1">
          <input
            type="number"
            inputMode="decimal"
            value={Number.isFinite(value) ? value : 0}
            min={min}
            max={max}
            step={step}
            onChange={(e) =>
              onChange(Math.min(max, Math.max(min, Number(e.target.value))))
            }
            aria-label={`${label} (valor)`}
            className="tnum w-24 rounded-btn border border-[var(--ds-line-strong)] bg-transparent px-2 py-1 text-right text-sm"
          />
          <span className="text-xs text-[var(--ds-mute)]">{suffix}</span>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ds-range w-full"
      />
    </div>
  );
}

export function LiveCalculator({ heading = true }: { heading?: boolean }) {
  const [price, setPrice] = useState(120_000);
  const [rent, setRent] = useState(650);
  const [downPct, setDownPct] = useState(30);
  const [rate, setRate] = useState(3.5);
  const [itp, setItp] = useState(DEFAULT_ITP_PCT);

  const { plain, levered } = useMemo(() => {
    const base = {
      purchasePrice: price,
      monthlyRent: rent,
      itpPct: itp,
      renovation: closingCosts(price),
      annualExpenses: rent * 12 * EXPENSE_RATIO,
    };
    return {
      plain: calculateBuyToLet({ ...base, downPaymentPct: 100 }),
      levered: calculateBuyToLet({
        ...base,
        downPaymentPct: downPct,
        mortgageRatePct: rate,
        mortgageYears: 25,
      }),
    };
  }, [price, rent, downPct, rate, itp]);

  const leveredBetter =
    levered.roiOnCashInvestedPct > plain.roiOnCashInvestedPct;

  const column = (title: string, r: typeof plain, highlight: boolean) => (
    <div className="rounded-tile border border-[var(--ds-line-strong)] p-5">
      <h3 className="mb-1 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">
        {title}
      </h3>
      <p
        className={cn(
          "tnum mb-4 font-heading text-4xl font-light",
          highlight ? "text-lime-300" : "",
          r.roiOnCashInvestedPct < 0 && "text-negative",
        )}
      >
        {formatPct(r.roiOnCashInvestedPct)}
      </p>
      <DataTable
        rows={[
          { label: "Capital invertido", value: formatEur(r.totalInvestment) },
          {
            label: "Cuota hipoteca / año",
            value: formatEur(r.annualMortgagePayment),
          },
          {
            label: "Cash flow anual",
            value: formatEur(r.annualCashFlow),
            negative: r.annualCashFlow < 0,
          },
        ]}
      />
    </div>
  );

  return (
    <SectionShell variant="dark" id="calculadora" labelledBy="calc-title" className={heading ? undefined : "!pt-0"}>
      {heading ? (
        <Reveal>
          <div className="mb-12 max-w-2xl">
            <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">
              Calculadora en vivo
            </p>
            <h2
              id="calc-title"
              className="font-heading text-headline font-light"
            >
              Con y sin hipoteca: mira cómo cambia tu rentabilidad
            </h2>
          </div>
        </Reveal>
      ) : (
        <span id="calc-title" className="sr-only">
          Calculadora de rentabilidad
        </span>
      )}
      <Reveal delay={0.1}>
        <FramedModule
          title="Simulador buy-to-let"
          bodyClassName="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]"
        >
          <div className="space-y-6">
            <NumberField
              label="Precio de compra"
              value={price}
              onChange={setPrice}
              min={20_000}
              max={600_000}
              step={1000}
              suffix="€"
            />
            <NumberField
              label="Alquiler mensual"
              value={rent}
              onChange={setRent}
              min={150}
              max={3000}
              step={10}
              suffix="€/mes"
            />
            <NumberField
              label="Entrada (con hipoteca)"
              value={downPct}
              onChange={setDownPct}
              min={10}
              max={100}
              step={5}
              suffix="%"
            />
            <NumberField
              label="Interés hipoteca (25 años)"
              value={rate}
              onChange={setRate}
              min={0.5}
              max={8}
              step={0.1}
              suffix="%"
            />
            <div>
              <label
                htmlFor="itp-sel"
                className="mb-2 block text-sm text-[var(--ds-mute)]"
              >
                ITP de la comunidad
              </label>
              <select
                id="itp-sel"
                value={itp}
                onChange={(e) => setItp(Number(e.target.value))}
                className="w-full rounded-btn border border-[var(--ds-line-strong)] bg-ink-900 px-3 py-2 text-sm"
              >
                <option value={DEFAULT_ITP_PCT}>
                  Media orientativa ({DEFAULT_ITP_PCT} %)
                </option>
                {ITP_BY_CCAA.map((r) => (
                  <option key={r.slug} value={r.pct}>
                    {r.ccaa} ({r.pct.toString().replace(".", ",")} %)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <div className="grid gap-4 sm:grid-cols-2" aria-live="polite">
              {column("Sin apalancamiento", plain, !leveredBetter)}
              {column(
                `Con hipoteca (${downPct} % entrada)`,
                levered,
                leveredBetter,
              )}
            </div>
            <p className="mt-5 rounded-tile border border-[var(--ds-line)] p-4 text-xs leading-relaxed text-[var(--ds-mute)]">
              <strong className="font-medium text-white">Fórmula:</strong> ROI
              sobre capital = (renta anual − gastos del {EXPENSE_RATIO * 100} %
              − cuota hipoteca) ÷ (entrada + ITP + gastos de cierre del 1 % +
              300 €). Valores editables a modo de ejemplo: no son datos de
              mercado.
            </p>
          </div>
        </FramedModule>
      </Reveal>
      <Disclaimer short className="mt-5" />
    </SectionShell>
  );
}
