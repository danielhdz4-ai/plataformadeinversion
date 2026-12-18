"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AppScrollPage } from "@/components/app/AppScrollPage";
import { PLAN_LIST, PLAN_ROW_LABELS, PLAN_ROW_ORDER, parsePlanParam } from "@/lib/plans";
import { StripeCheckoutButton } from "@/components/app/StripeCheckoutButton";
import { planRowAllowedForMarketing } from "@/lib/plans-implemented";
import { stripePaymentsLive } from "@/lib/stripe/public";
import { useSession } from "@/lib/ui/use-session";
import { useEntitlements } from "@/lib/ui/use-entitlements";

function PlansView() {
  const params = useSearchParams();
  const wanted = parsePlanParam(params.get("plan"));
  const { email, isAdmin } = useSession();
  const ent = useEntitlements();
  const paymentsLive = stripePaymentsLive();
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
            ) : paymentsLive ? (
              <>
                El plan <strong>Gratis</strong> es una <strong>vista previa</strong> con límites. Puedes pasar a{" "}
                <strong>Starter</strong> o <strong>Plus</strong> con suscripción mensual; el pago es seguro con Stripe y
                puedes cancelar cuando quieras.
              </>
            ) : (
              <>
                El plan <strong>Gratis</strong> es una <strong>vista previa</strong>: ves la plataforma con límites. Los
                planes de pago se activan en cuanto el cobro esté configurado en el entorno.
              </>
            )}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PLAN_LIST.map((p) => {
            const highlight = wanted === p.id;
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
                  {PLAN_ROW_ORDER.filter(
                    (k) => planRowAllowedForMarketing(k) && p.rows[k] !== false
                  ).map((k) => (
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
                    {ent.planId === "free" && !ent.loading ? "Plan actual" : "Incluido al registrarte"}
                  </p>
                ) : paymentsLive ? (
                  ent.planId === p.id && ent.isPaid ? (
                    <p className="mt-5 rounded-lg border border-lime py-2.5 text-center text-sm font-semibold text-lime">
                      Tu plan actual
                    </p>
                  ) : (
                    <StripeCheckoutButton
                      planId={p.id}
                      label={`Suscribirse — ${p.priceMonthlyEur} €/mes`}
                      className="mt-5 block w-full rounded-lg bg-lime py-2.5 text-center text-sm font-semibold text-lime-ink disabled:opacity-50"
                    />
                  )
                ) : (
                  <p className="mt-5 rounded-lg border border-line py-2.5 text-center text-sm font-semibold text-ink-muted">
                    Próximamente
                  </p>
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
