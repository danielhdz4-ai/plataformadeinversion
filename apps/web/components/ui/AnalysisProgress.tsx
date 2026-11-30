"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type ProgressStep = { label: string; detail?: string };

/** Segundos transcurridos mientras `active` es true. */
export function useElapsed(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return;
    setSeconds(0);
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [active]);
  return seconds;
}

/**
 * Avanza solo por los pasos mientras dura la carga y se queda en el último
 * hasta que la operación termina (`active` pasa a false).
 */
export function useAutoStep(count: number, active: boolean, msPerStep = 2200) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    setIndex(0);
    const t = window.setInterval(() => setIndex((i) => Math.min(i + 1, count - 1)), msPerStep);
    return () => window.clearInterval(t);
  }, [active, count, msPerStep]);
  return index;
}

function formatClock(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function RadarGlyph({ size = 44 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="relative grid shrink-0 place-items-center rounded-full border border-lime/60"
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-[22%] rounded-full border border-lime/35" />
      <span className="ri-sweep absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, transparent 0 70%, rgba(224,252,185,0.55) 100%)" }} />
      <span className="relative h-1.5 w-1.5 rounded-full bg-lime" />
    </span>
  );
}

function StepMark({ state }: { state: "done" | "current" | "todo" }) {
  if (state === "done") {
    return (
      <svg viewBox="0 0 16 16" className="mt-[3px] h-3.5 w-3.5 shrink-0 text-lime" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <path d="M3 8.5l3.2 3.2L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === "current") {
    return (
      <span className="relative mt-[5px] grid h-3.5 w-3.5 shrink-0 place-items-center" aria-hidden>
        <span className="ri-ping absolute h-3 w-3 rounded-full bg-lime/50" />
        <span className="h-2 w-2 rounded-full bg-lime" />
      </span>
    );
  }
  return <span className="mt-[7px] ml-[3px] h-2 w-2 shrink-0 rounded-full border border-ink-muted/50" aria-hidden />;
}

type Props = {
  title: string;
  subtitle?: string;
  steps: ProgressStep[];
  /** Paso en curso (0-based). Los anteriores se muestran completados. */
  activeIndex: number;
  /** Todo completado: marca todos los pasos como hechos. */
  finished?: boolean;
  /** Si se conoce, muestra barra determinada (0-100). */
  percent?: number | null;
  hint?: string;
  onClose?: () => void;
  showClock?: boolean;
  /** `modal`: tarjeta centrada con fondo difuminado. `card`: solo la tarjeta. */
  variant?: "modal" | "card" | "overlay";
  className?: string;
};

/**
 * Panel de carga con pasos y reloj. Mismo lenguaje visual que la web:
 * negro, líneas finas, lima pálido y Montserrat ligera.
 */
export function AnalysisProgress({
  title,
  subtitle,
  steps,
  activeIndex,
  finished = false,
  percent = null,
  hint = "Mantén abierta esta ventana.",
  onClose,
  showClock = true,
  variant = "card",
  className = "",
}: Props) {
  const seconds = useElapsed(!finished);
  const current = steps[Math.min(activeIndex, steps.length - 1)];
  const done = steps.length ? Math.min(finished ? steps.length : activeIndex, steps.length) : 0;
  const pct = percent ?? Math.round(((done + (finished ? 0 : 0.5)) / Math.max(steps.length, 1)) * 100);

  const card = (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!finished}
      className={`w-full max-w-[440px] overflow-hidden rounded-md border border-line bg-surface shadow-2xl ${className}`}
    >
      <div className="flex items-center gap-3.5 px-5 pb-4 pt-5">
        <RadarGlyph />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-[15px] font-medium text-ink">{title}</p>
          {subtitle && <p className="truncate text-[12px] text-ink-muted">{subtitle}</p>}
        </div>
        {showClock && (
          <span className="rounded-sm border border-line px-2 py-1 font-mono text-[11px] tabular-nums text-ink-muted">
            {formatClock(seconds)}
          </span>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition hover:border-ink/60 hover:text-ink"
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M3 3l10 10M13 3L3 13" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      <ol className="space-y-3.5 border-t border-line px-5 py-5">
        {steps.map((s, i) => {
          const state = finished || i < activeIndex ? "done" : i === activeIndex ? "current" : "todo";
          return (
            <li key={s.label} className="flex gap-3">
              <StepMark state={state} />
              <div className="min-w-0">
                <p
                  className={`text-[13.5px] leading-snug ${
                    state === "current" ? "font-medium text-ink" : state === "done" ? "text-ink-muted" : "text-ink-muted/70"
                  }`}
                >
                  {s.label}
                </p>
                {state === "current" && s.detail && (
                  <p className="ri-caret mt-1 text-[12px] leading-snug text-ink-muted">{s.detail}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="px-5 pb-5">
        <div className="h-px w-full bg-line" aria-hidden>
          <div
            className="h-px bg-lime transition-[width] duration-700 ease-out"
            style={{ width: `${Math.max(6, Math.min(100, pct))}%` }}
          />
        </div>
        {!finished && hint && <p className="mt-4 text-center text-[11.5px] text-ink-muted">{hint}</p>}
        {!finished && current && !current.detail && <span className="sr-only">{current.label}</span>}
      </div>
    </div>
  );

  if (variant === "modal") {
    if (typeof document === "undefined") return null;
    return createPortal(
      <div className="fixed inset-0 z-[260] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">{card}</div>,
      document.body
    );
  }
  if (variant === "overlay") {
    return <div className="absolute inset-0 z-30 grid place-items-center bg-void/75 p-4 backdrop-blur-sm">{card}</div>;
  }
  return card;
}

/** Franja compacta de carga: radar + mensaje rotatorio + reloj. */
export function InlineProgress({ messages, className = "" }: { messages: string[]; className?: string }) {
  const index = useAutoStep(messages.length, true, 2400);
  const seconds = useElapsed(true);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-5 flex items-center gap-3.5 rounded-md border border-line bg-surface px-4 py-3 ${className}`}
    >
      <RadarGlyph size={30} />
      <p className="ri-caret min-w-0 flex-1 truncate text-[13px] text-ink">{messages[index]}</p>
      <span className="font-mono text-[11px] tabular-nums text-ink-muted">{formatClock(seconds)}</span>
    </div>
  );
}
