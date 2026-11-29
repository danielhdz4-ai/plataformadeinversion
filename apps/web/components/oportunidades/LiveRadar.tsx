"use client";

import { useEffect, useMemo, useState } from "react";

/**
 * Radar en vivo: barrido cónico, anillos de rejilla, ecos que aparecen
 * a medida que el scraper encuentra inmuebles y contador de progreso.
 * Todos los datos que muestra son locales (no bloquean el fetch real).
 */
export function LiveRadar({
  label,
  found,
  target = 220,
  portals = ["Fotocasa", "pisos.com", "Solvia", "Hipoges", "habitaclia"],
  compact = false,
}: {
  label?: string | null;
  found: number;
  target?: number;
  portals?: string[];
  compact?: boolean;
}) {
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setPulse((p) => p + 1), 4200);
    return () => window.clearInterval(t);
  }, []);

  const pct = Math.min(100, Math.round((found / Math.max(1, target)) * 100));

  // Ecos deterministas por pulso: no depende de random para no re-renderizar de más.
  const echoes = useMemo(() => {
    const out: { x: number; y: number; r: number; delay: number }[] = [];
    const n = Math.min(14, Math.max(4, Math.floor(found / 12) + 3));
    for (let i = 0; i < n; i++) {
      const a = ((i * 137.508 + pulse * 13) % 360) * (Math.PI / 180);
      const d = 0.25 + ((i * 0.19) % 0.75);
      out.push({
        x: 50 + Math.cos(a) * d * 44,
        y: 50 + Math.sin(a) * d * 44,
        r: i % 3 === 0 ? 2 : 1.3,
        delay: (i % 5) * 0.18,
      });
    }
    return out;
  }, [found, pulse]);

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-deep via-deep/80 to-void p-5 ${
        compact ? "" : "min-h-[240px]"
      }`}
    >
      <div className="relative" style={{ width: compact ? 150 : 210, height: compact ? 150 : 210 }}>
        <div className="absolute inset-0 rounded-full border border-lime/30" />
        <div className="absolute inset-[14%] rounded-full border border-lime/20" />
        <div className="absolute inset-[28%] rounded-full border border-lime/15" />
        <div className="absolute inset-[42%] rounded-full border border-lime/10" />
        <div className="absolute left-1/2 top-0 h-full w-[1px] -translate-x-1/2 bg-lime/10" />
        <div className="absolute top-1/2 left-0 h-[1px] w-full -translate-y-1/2 bg-lime/10" />
        <div
          className="brasa-radar-sweep absolute inset-0 rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(198,242,78,0.55) 0deg, rgba(198,242,78,0.12) 32deg, transparent 70deg, transparent 360deg)",
          }}
        />
        {echoes.map((e, i) => (
          <span
            key={i}
            className="brasa-radar-echo absolute rounded-full bg-mint"
            style={{
              left: `${e.x}%`,
              top: `${e.y}%`,
              width: e.r * 2,
              height: e.r * 2,
              animationDelay: `${e.delay}s`,
            }}
          />
        ))}
        <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime shadow-[0_0_18px_4px_rgba(198,242,78,0.45)]" />
      </div>

      <div className="mt-4 w-full max-w-xs text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">
          <span className="brasa-live-dot mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-lime align-middle" />
          Escaneando{label ? ` ${label}` : " España"}
        </p>
        <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-ink">
          {found.toLocaleString("es-ES")}
          <span className="ml-1 text-xs font-semibold text-ink-muted">inmuebles</span>
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-void">
          <div
            className="brasa-radar-bar h-full rounded-full bg-gradient-to-r from-lime/70 to-lime-bright"
            style={{ width: `${Math.max(6, pct)}%` }}
          />
        </div>
        <p className="mt-2 truncate text-[10px] text-ink-muted/80">{portals.join(" · ")}</p>
      </div>
    </div>
  );
}
