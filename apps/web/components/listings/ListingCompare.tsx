"use client";

import type { ListingSummary } from "@/lib/listing/summary-types";
import Link from "next/link";
import { useMemo, useState } from "react";

export type CompareListing = {
  id: string;
  title: string | null;
  city: string | null;
  price: number;
  sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  thumbnailUrl: string | null;
  sourcePortal: string | null;
  summary?: ListingSummary | null;
};

type Row = {
  label: string;
  /** valor formateado, mejor = mayor */
  get: (l: CompareListing) => number | null;
  fmt: (n: number) => string;
  /** true si valores bajos son mejores (precio) */
  lowerIsBetter?: boolean;
};

const eur = (n: number) => `${Math.round(n).toLocaleString("es-ES")} €`;
const num = (n: number, d = 0) =>
  n.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });

const ROWS: Row[] = [
  { label: "Precio", get: (l) => l.price, fmt: eur, lowerIsBetter: true },
  {
    label: "€/m²",
    get: (l) => l.summary?.pricePerSqm ?? (l.sqm && l.sqm > 0 ? l.price / l.sqm : null),
    fmt: eur,
    lowerIsBetter: true,
  },
  { label: "m²", get: (l) => l.sqm, fmt: (n) => `${num(n)} m²` },
  { label: "Dormitorios", get: (l) => l.bedrooms, fmt: (n) => num(n) },
  { label: "Baños", get: (l) => l.bathrooms, fmt: (n) => num(n) },
  { label: "Valoración", get: (l) => l.summary?.opportunity.valuationMid ?? null, fmt: eur },
  {
    label: "Descuento",
    get: (l) => l.summary?.opportunity.discountPct ?? null,
    fmt: (n) => `${n > 0 ? "−" : "+"}${num(Math.abs(n), 1)} %`,
  },
  { label: "ROI bruto", get: (l) => l.summary?.roi.grossRoiPct ?? null, fmt: (n) => `${num(n, 2)} %` },
  { label: "Alquiler est.", get: (l) => l.summary?.roi.rentEstMonthly ?? null, fmt: (n) => `${eur(n)}/mes` },
  { label: "Score", get: (l) => l.summary?.opportunity.opportunityScore ?? null, fmt: (n) => num(n) },
  {
    label: "Bajada de precio",
    get: (l) => l.summary?.priceDrop?.pct ?? null,
    fmt: (n) => `↓ ${num(n, 1)} %`,
  },
  { label: "Año catastral", get: (l) => l.summary?.catastralYearBuilt ?? null, fmt: (n) => num(n) },
];

function thumb(url: string | null) {
  if (!url) return null;
  if (url.includes("pisos.com") || url.includes("kelify.com")) {
    return `/api/image-proxy?u=${encodeURIComponent(url)}`;
  }
  return url;
}

export function ListingCompare({
  listings,
  onRemove,
  onClose,
}: {
  listings: CompareListing[];
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const [mobileCol, setMobileCol] = useState(0);

  // Mejor valor por fila (para resaltado).
  const best = useMemo(() => {
    const out: Record<string, number | null> = {};
    for (const row of ROWS) {
      const vals = listings
        .map((l) => row.get(l))
        .filter((v): v is number => v != null && Number.isFinite(v));
      if (!vals.length) {
        out[row.label] = null;
        continue;
      }
      out[row.label] = row.lowerIsBetter ? Math.min(...vals) : Math.max(...vals);
    }
    return out;
  }, [listings]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-void/97 backdrop-blur-sm">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-6">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-ink">Comparador</h2>
          <p className="text-xs text-ink-muted">{listings.length} inmuebles · el mejor valor de cada fila va destacado</p>
        </div>
        <div className="flex items-center gap-2">
          {listings.length > 1 && (
            <div className="flex gap-1 rounded-lg border border-line p-0.5 sm:hidden">
              {listings.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setMobileCol(i)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    mobileCol === i ? "bg-lime text-lime-ink" : "text-ink-muted"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-lime/60"
          >
            Cerrar
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
        <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-32 bg-void pb-3 text-left align-bottom text-[10px] font-bold uppercase tracking-wider text-ink-muted sm:w-44">
                Métrica
              </th>
              {listings.map((l, i) => (
                <th
                  key={l.id}
                  className={`pb-3 pl-3 align-bottom ${i === mobileCol ? "" : "hidden sm:table-cell"}`}
                >
                  <div className="brasa-card overflow-hidden text-left">
                    <div className="relative aspect-[16/10] bg-deep">
                      {thumb(l.thumbnailUrl) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb(l.thumbnailUrl)!}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] uppercase tracking-wider text-ink-muted">
                          {l.sourcePortal ?? "Inmueble"}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemove(l.id)}
                        aria-label="Quitar del comparador"
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white"
                      >
                        ×
                      </button>
                    </div>
                    <div className="p-2.5">
                      <Link
                        href={`/app/inmuebles/${l.id}`}
                        className="line-clamp-2 text-xs font-semibold leading-snug text-ink hover:text-lime"
                      >
                        {l.title ?? "Inmueble"}
                      </Link>
                      <p className="mt-0.5 truncate text-[10px] text-ink-muted">{l.city}</p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="group">
                <td className="sticky left-0 z-10 border-t border-line bg-void py-2.5 pr-3 text-[11px] font-semibold text-ink-muted">
                  {row.label}
                </td>
                {listings.map((l, i) => {
                  const v = row.get(l);
                  const isBest = v != null && best[row.label] != null && v === best[row.label];
                  return (
                    <td
                      key={l.id}
                      className={`border-t border-line py-2.5 pl-3 tabular-nums ${
                        i === mobileCol ? "" : "hidden sm:table-cell"
                      } ${isBest ? "font-extrabold text-lime" : "text-ink"}`}
                    >
                      {v == null ? <span className="text-ink-muted/50">—</span> : row.fmt(v)}
                      {isBest && (
                        <span className="ml-1 rounded bg-lime/15 px-1 py-0.5 text-[9px] font-bold uppercase text-lime">
                          mejor
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
