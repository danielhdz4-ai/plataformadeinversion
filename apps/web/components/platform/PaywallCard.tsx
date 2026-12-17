"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { FREE_SHOWCASE_LIMIT } from "@/lib/plans";

/** Bloque estándar cuando una acción requiere un plan de pago. */
export function PaywallCard({
  title,
  description,
  bullets,
  primaryHref = "/app/premium?plan=starter",
  primaryLabel = "Ver planes y precios",
  secondaryHref = "/registro",
  secondaryLabel,
  compact,
}: {
  title: string;
  description: ReactNode;
  bullets?: string[];
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`frame frame-accent ${compact ? "p-4" : ""}`}
      role="region"
      aria-label={title}
    >
      <h2 className="frame-legend">{title}</h2>
      <p className={`text-sm text-ink-muted ${compact ? "mt-0" : ""}`}>{description}</p>
      {bullets && bullets.length > 0 && (
        <ul className="mt-4 space-y-2 text-[13px] text-ink">
          {bullets.map((b) => (
            <li key={b} className="flex gap-2">
              <span className="text-lime" aria-hidden>
                ✓
              </span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={primaryHref} className="btn btn-primary">
          {primaryLabel}
        </Link>
        {secondaryLabel && secondaryHref && (
          <Link href={secondaryHref} className="btn btn-ghost">
            {secondaryLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

export function PreviewModeBanner() {
  return (
    <div className="border-b border-lime/25 bg-lime/5 px-4 py-2.5 text-center text-[12px] text-ink lg:px-8">
      <span className="font-medium text-ink">Vista previa del plan Gratis.</span>{" "}
      <span className="text-ink-muted">
        Hasta {FREE_SHOWCASE_LIMIT} oportunidades, 1 scan gratuito cada mes (se renueva) y vistas previa de ficha. Para catálogo completo, fichas, mercado, enlaces al
        portal y análisis IA necesitas{" "}
      </span>
      <Link href="/app/premium" className="font-semibold text-lime underline underline-offset-2">
        Starter o Plus
      </Link>
      .
    </div>
  );
}