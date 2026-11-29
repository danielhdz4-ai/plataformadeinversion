"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AppScrollPage } from "@/components/app/AppScrollPage";
import { LEGAL } from "@/lib/legal-config";
import { PLAN_LIST, PLAN_ROW_LABELS, PLAN_ROW_ORDER, parsePlanParam } from "@/lib/plans";
import { useSession } from "@/lib/ui/use-session";

function PlansView() {
  const params = useSearchParams();
  const wanted = parsePlanParam(params.get("plan"));
  const { email, isAdmin } = useSession();
  return (
    <AppScrollPage>
      <div className="space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Tu plan</p>
          <h1 className="mt-2 text-3xl font-bold text-ink">Planes y suscripción</h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            {isAdmin ? (
              <>
                Cuenta de <strong>administrador</strong>: tienes acceso completo, equivalente al plan Plus, sin coste.
              </>
            ) : (
              <>
                El plan <strong>Gratis</strong> es una <strong>vista previa</strong>: ves la plataforma y hasta 10
                oportunidades. Para fichas completas, análisis de mercado, enlaces al anuncio original, IA y exportación
                necesitas <strong>Starter</strong> o <strong>Plus</strong>. El cobro se activará próximamente; puedes
                solicitar tu plan ya. Sin permanencia.
              </>
            )}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PLAN_LIST.map((p) => {
            const highlight = wanted === p.id;
            const subject = encodeURIComponent(`Solicitud de plan ${p.name}`);
            const body = encodeURIComponent(`Quiero activar el plan ${p.name}.${email ? `\nCuenta: ${email}` : ""}`);
            return (
              <article
                key={p.id}
                className={`rounded-2xl border bg-surface p-5 ${highlight ? "border-lime" : "border-line"}`}
              >
                <h2 className="text-sm font-semibold uppercase tracking-widest text-ink-muted">{p.name}</h2>
                <p className="mt-2 text-3xl font-bold text-ink">
                  {p.priceMonthlyEur} €<span className="text-sm font-medium text-ink-muted">{p.priceMonthlyEur ? "/mes" : ""}</span>
                </p>
                <p className="mt-2 text-sm text-ink-muted">{p.tagline}</p>
                <ul className="mt-4 space-y-2 text-sm text-ink">
                  {PLAN_ROW_ORDER.filter((k) => p.rows[k] !== false).map((k) => (
                    <li key={k} className="flex gap-2">
                      <span className="text-lime" aria-hidden>
                        ✓
                      </span>
                      <span>
                        <span className="text-ink-muted">{PLAN_ROW_LABELS[k]}: </span>
                        {p.rows[k] === true ? "Incluido" : String(p.rows[k])}
                      </span>
                    </li>
                  ))}
                </ul>
                {isAdmin ? (
                  <p className="mt-5 rounded-lg border border-line py-2.5 text-center text-sm font-semibold text-ink-muted">
                    {p.id === "plus" ? "Acceso de administrador" : "Incluido en tu acceso"}
                  </p>
                ) : p.id === "free" ? (
                  <p className="mt-5 rounded-lg border border-line py-2.5 text-center text-sm font-semibold text-ink-muted">
                    Plan actual
                  </p>
                ) : (
                  <a
                    href={`mailto:${LEGAL.email}?subject=${subject}&body=${body}`}
                    className="mt-5 block rounded-lg bg-lime py-2.5 text-center text-sm font-semibold text-lime-ink"
                  >
                    Solicitar {p.name}
                  </a>
                )}
              </article>
            );
          })}
        </div>
        <Link href="/app/explorar" className="inline-block text-sm font-medium text-ink-muted underline">
          ← Seguir explorando
        </Link>
      </div>
    </AppScrollPage>
  );
}

export default function PremiumPage() {
  return (
    <Suspense>
      <PlansView />
    </Suspense>
  );
}
