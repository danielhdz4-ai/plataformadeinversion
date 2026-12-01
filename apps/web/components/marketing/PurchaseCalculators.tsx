"use client";

import { useId, useState } from "react";
import { DataTable } from "@/components/ui/DataTable";
import { FramedModule } from "@/components/ui/FramedModule";
import { SectionShell } from "@/components/ui/SectionShell";
import { ITP_BY_CCAA, closingCosts } from "@/lib/marketing/itp";
import { formatEur, formatPct } from "@/lib/ui/format";
import { Disclaimer } from "./Disclaimer";

type Mode = "itp" | "gastos";

/** Calculadoras de ITP y de gastos de compra (misma base de cálculo que la plataforma). */
export function PurchaseCalculators({ mode }: { mode: Mode }) {
  const priceId = useId();
  const ccaaId = useId();
  const [price, setPrice] = useState(120_000);
  const [slug, setSlug] = useState("madrid");
  const row = ITP_BY_CCAA.find((r) => r.slug === slug) ?? ITP_BY_CCAA[0];
  const safePrice = Number.isFinite(price) && price > 0 ? price : 0;
  const itp = (safePrice * row.pct) / 100;
  const closing = closingCosts(safePrice);
  const total = safePrice + itp + closing;

  return (
    <SectionShell variant="dark" labelledBy="pc-title" className="!pt-0">
      <span id="pc-title" className="sr-only">
        {mode === "itp" ? "Calculadora de ITP" : "Calculadora de gastos de compra"}
      </span>
      <FramedModule
        title={mode === "itp" ? "Calcula tu ITP" : "Gastos de compra"}
        bodyClassName="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]"
      >
        <div className="space-y-6">
          <div>
            <label htmlFor={priceId} className="mb-2 block text-sm text-[var(--ds-mute)]">
              Precio de compra (€)
            </label>
            <input
              id={priceId}
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="tnum w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor={ccaaId} className="mb-2 block text-sm text-[var(--ds-mute)]">
              Comunidad autónoma
            </label>
            <select
              id={ccaaId}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 text-sm"
            >
              {ITP_BY_CCAA.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.ccaa} ({r.pct.toString().replace(".", ",")} %)
                </option>
              ))}
            </select>
            {row.note ? <p className="mt-2 text-xs text-[var(--ds-mute)]">{row.note}</p> : null}
          </div>
        </div>
        <div aria-live="polite">
          <DataTable
            rows={[
              { label: `ITP (${formatPct(row.pct)})`, value: formatEur(itp) },
              ...(mode === "gastos"
                ? [{ label: "Notaría, registro y gestoría (est.)", value: formatEur(closing) }]
                : []),
              {
                label: mode === "itp" ? "Precio + ITP" : "Coste total de compra",
                value: formatEur(mode === "itp" ? safePrice + itp : total),
              },
            ]}
          />
          <p className="mt-5 text-xs leading-relaxed text-[var(--ds-mute)]">
            Tipo general orientativo para vivienda de segunda mano. Algunas comunidades aplican tipos reducidos o tramos
            según el perfil del comprador y el valor del inmueble. Los gastos de cierre se estiman en un 1 % del precio
            más 300 €.
          </p>
        </div>
      </FramedModule>
      <Disclaimer short className="mt-5" />
    </SectionShell>
  );
}
