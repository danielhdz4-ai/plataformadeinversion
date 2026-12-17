"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { OnboardingStep } from "@/lib/platform/onboarding";
import { FREE_SHOWCASE_LIMIT } from "@/lib/plans";

const LS_KEY = "ri-onboarding-v1";

type StepDef = {
  id: OnboardingStep;
  title: string;
  hint: string;
  href: string;
  cta: string;
};

const STEPS: StepDef[] = [
  {
    id: "explore",
    title: "Explora oportunidades",
    hint: `Ves hasta ${FREE_SHOWCASE_LIMIT} inmuebles destacados en el plan Gratis.`,
    href: "/app/oportunidades",
    cta: "Abrir feed",
  },
  {
    id: "listing",
    title: "Abre una ficha",
    hint: "Vista previa sin mercado completo ni enlace al portal.",
    href: "/app/oportunidades",
    cta: "Ver un inmueble",
  },
  {
    id: "scan",
    title: "Haz tu scan del mes",
    hint: "Demo en La Barceloneta: zona y filtros listos en un clic.",
    href: "/app/scan/nuevo?demo=1",
    cta: "Scan express",
  },
  {
    id: "plans",
    title: "Conoce Starter y Plus",
    hint: "Fichas completas, IA, alertas y catálogo sin límite.",
    href: "/app/premium",
    cta: "Ver planes",
  },
];

function loadLocal(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed ?? {};
  } catch {
    return {};
  }
}

function saveLocal(done: Record<string, boolean>) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(done));
  } catch {
    /* */
  }
}

/** Checklist de primeros pasos para cuentas en plan Gratis. */
export function FreemiumOnboarding({
  dismissedAt,
  serverSteps,
}: {
  dismissedAt?: string | null;
  serverSteps?: Record<string, string> | null;
}) {
  const [hidden, setHidden] = useState(Boolean(dismissedAt));
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const local = loadLocal();
    const merged: Record<string, boolean> = {};
    for (const s of STEPS) {
      merged[s.id] = Boolean(local[s.id] || serverSteps?.[s.id]);
    }
    setDone(merged);
  }, [serverSteps]);

  const completedCount = useMemo(() => STEPS.filter((s) => done[s.id]).length, [done]);

  const markStep = useCallback(async (step: OnboardingStep) => {
    setDone((d) => {
      const next = { ...d, [step]: true };
      saveLocal(next);
      return next;
    });
    try {
      await fetch("/api/me/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step }),
      });
    } catch {
      /* best-effort */
    }
  }, []);

  const dismiss = useCallback(async () => {
    setHidden(true);
    try {
      await fetch("/api/me/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dismiss: true }),
      });
    } catch {
      /* */
    }
  }, []);

  if (hidden || completedCount >= STEPS.length) return null;

  return (
    <section className="brasa-card brasa-rise overflow-hidden border-lime/30 bg-gradient-to-br from-surface to-deep p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime">Primeros pasos</p>
          <h2 className="mt-1 text-lg font-bold text-ink">Activa tu plan Gratis en 4 minutos</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {completedCount}/{STEPS.length} completados — sin tarjeta, con límites claros.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void dismiss()}
          className="text-xs text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Ocultar
        </button>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {STEPS.map((s, i) => {
          const checked = done[s.id];
          return (
            <li
              key={s.id}
              className={`rounded-xl border px-3 py-3 text-sm ${
                checked ? "border-lime/50 bg-lime/5" : "border-line bg-void/40"
              }`}
            >
              <div className="flex items-start gap-2">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                    checked ? "bg-lime text-lime-ink" : "border border-line text-ink-muted"
                  }`}
                  aria-hidden
                >
                  {checked ? "✓" : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{s.title}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{s.hint}</p>
                  {!checked && (
                    <Link
                      href={s.href}
                      onClick={() => void markStep(s.id)}
                      className="mt-2 inline-block text-xs font-semibold text-lime hover:underline"
                    >
                      {s.cta} →
                    </Link>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/app/premium"
          onClick={() => void markStep("plans")}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-5 py-2 text-sm font-semibold text-lime-ink transition hover:brightness-105"
        >
          Quitar límites con Starter
        </Link>
      </div>
    </section>
  );
}