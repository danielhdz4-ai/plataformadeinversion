"use client";

import Link from "next/link";
import { Frame } from "@/components/settings/ui";
import { LEGAL } from "@/lib/legal-config";
import { PLAN_LIST } from "@/lib/plans";

export function PlanSection({ isAdmin, email }: { isAdmin: boolean; email: string | null }) {
  const current = isAdmin ? PLAN_LIST.find((p) => p.id === "plus") : PLAN_LIST.find((p) => p.id === "free");
  return (
    <div className="space-y-10">
      <Frame
        title="Tu plan actual"
        accent
        description={
          isAdmin
            ? undefined
            : "El plan Gratis es una vista previa. Los análisis completos, fichas, enlaces a anuncios e IA requieren un plan de pago."
        }
      >
        <dl>
          <div className="data-row">
            <dt>Plan</dt>
            <dd>{isAdmin ? "Administrador (acceso Plus)" : (current?.name ?? "Gratis")}</dd>
          </div>
          <div className="data-row">
            <dt>Cuota mensual</dt>
            <dd>{isAdmin ? "0 €" : `${current?.priceMonthlyEur ?? 0} €`}</dd>
          </div>
          <div className="data-row">
            <dt>Cuenta</dt>
            <dd>{email ?? "—"}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/app/premium" className="btn btn-primary">
            Ver y comparar planes
          </Link>
          <a href={`mailto:${LEGAL.email}?subject=${encodeURIComponent("Consulta sobre mi plan")}`} className="btn btn-ghost">
            Hablar con nosotros
          </a>
        </div>
      </Frame>
      <Frame title="Facturación" description="Las facturas se emiten con los datos de tu perfil (nombre, empresa y NIF/CIF). Sin permanencia.">
        <p className="text-[13px] text-ink-muted">
          Cuando actives un plan de pago verás aquí tus facturas y podrás cambiar o cancelar la suscripción.
        </p>
      </Frame>
    </div>
  );
}
