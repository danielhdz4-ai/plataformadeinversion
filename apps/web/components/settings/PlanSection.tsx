"use client";

import Link from "next/link";
import { Frame } from "@/components/settings/ui";
import { LEGAL } from "@/lib/legal-config";
import { PLAN_LIST } from "@/lib/plans";
import { useEntitlements } from "@/lib/ui/use-entitlements";

export function PlanSection({ isAdmin, email }: { isAdmin: boolean; email: string | null }) {
  const ent = useEntitlements();
  const plan = PLAN_LIST.find((p) => p.id === ent.planId) ?? PLAN_LIST.find((p) => p.id === "free");
  const isPlus = ent.planId === "plus" || ent.isPaid;

  return (
    <div className="space-y-10">
      <Frame
        title="Tu plan actual"
        accent
        description={
          ent.previewMode
            ? "El plan Gratis es una vista previa. Los análisis completos, fichas, enlaces a anuncios e IA requieren un plan de pago."
            : undefined
        }
      >
        <dl>
          <div className="data-row">
            <dt>Plan</dt>
            <dd>
              {isAdmin ? "Administrador (acceso Plus)" : (plan?.name ?? "Gratis")}
              {isPlus && !isAdmin ? (
                <span className="ml-2 rounded-sm border border-lime/40 px-1.5 py-px text-[10px] font-bold uppercase tracking-widest text-lime">
                  Plus
                </span>
              ) : null}
            </dd>
          </div>
          <div className="data-row">
            <dt>Cuota mensual</dt>
            <dd>
              {isAdmin || ent.complimentaryPlus
                ? "0 € (cortesía)"
                : ent.isPaid
                  ? `${plan?.priceMonthlyEur ?? 0} €`
                  : "0 €"}
            </dd>
          </div>
          <div className="data-row">
            <dt>Cuenta</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <span>{email ?? "—"}</span>
              {isPlus ? (
                <span className="rounded-sm border border-lime/40 px-1.5 py-px text-[10px] font-bold uppercase tracking-widest text-lime">
                  Plus
                </span>
              ) : null}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          {!ent.isPaid && (
            <Link href="/app/premium" className="btn btn-primary">
              Ver y comparar planes
            </Link>
          )}
          <a
            href={`mailto:${LEGAL.email}?subject=${encodeURIComponent("Consulta sobre mi plan")}`}
            className="btn btn-ghost"
          >
            Hablar con nosotros
          </a>
        </div>
      </Frame>
      <Frame title="Facturación" description="Las facturas se emiten con los datos de tu perfil (nombre, empresa y NIF/CIF). Sin permanencia.">
        <p className="text-[13px] text-ink-muted">
          {ent.isPaid
            ? "Si contrataste con Stripe, ahí gestionas cobros y cancelación. Las cuentas Plus de cortesía no generan factura mensual."
            : "Cuando actives un plan de pago verás aquí tus facturas y podrás cambiar o cancelar la suscripción."}
        </p>
      </Frame>
    </div>
  );
}