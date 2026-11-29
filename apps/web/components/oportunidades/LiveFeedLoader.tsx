"use client";

import { LiveRadar } from "@/components/oportunidades/LiveRadar";
import { useEffect, useState } from "react";

/**
 * Estado de carga del feed: radar girando en vivo + barras animadas por portal.
 * El progreso es simulado pero monótono: se acerca al objetivo mientras se espera
 * y salta al valor real cuando llega la respuesta.
 */
const PORTALS = [
  { name: "Fotocasa", weight: 1.0 },
  { name: "pisos.com", weight: 0.9 },
  { name: "Solvia", weight: 0.75 },
  { name: "Hipoges", weight: 0.7 },
  { name: "habitaclia", weight: 0.45 },
  { name: "Kelify", weight: 0.4 },
];

export function LiveFeedLoader({ label = null, target = 220 }: { label?: string | null; target?: number }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 260);
    return () => window.clearInterval(t);
  }, []);

  const elapsed = tick * 0.26;
  // Crecimiento asintótico: nunca llega al 100 % hasta que la API responde.
  const found = Math.min(target * 0.92, Math.round(target * 0.92 * (1 - Math.exp(-elapsed / 6))));

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <LiveRadar label={label} found={found} target={target} portals={PORTALS.map((p) => p.name)} />

      <div className="brasa-card flex flex-col justify-center gap-3.5 p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Importando anuncios en vivo
          </p>
          <span className="text-[11px] font-bold tabular-nums text-lime">{found} / {target}</span>
        </div>

        {PORTALS.map((p, i) => {
          const local = Math.min(
            0.97,
            1 - Math.exp(-elapsed / (2.6 + i * 0.7))
          );
          const width = Math.max(4, Math.round(local * 100 * p.weight));
          return (
            <div key={p.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-ink">{p.name}</span>
                <span className="tabular-nums text-ink-muted">
                  {Math.round(local * 100 * p.weight)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-void">
                <div
                  className="brasa-radar-bar h-full rounded-full bg-gradient-to-r from-mint/70 to-lime-bright transition-[width] duration-500"
                  style={{ width: `${width}%`, animationDelay: `${i * 0.12}s` }}
                />
              </div>
            </div>
          );
        })}

        <div className="mt-1 flex items-end gap-1" aria-hidden>
          {Array.from({ length: 28 }).map((_, i) => {
            const base = 0.25 + 0.7 * Math.abs(Math.sin(i * 0.7 + tick * 0.25));
            return (
              <span
                key={i}
                className="brasa-live-bar w-full rounded-sm bg-lime/40"
                style={{
                  height: `${10 + base * 34}px`,
                  animationDelay: `${(i % 7) * 0.09}s`,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
