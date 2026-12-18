import { Button } from "@/components/ui/Button";
import { FramedModule } from "@/components/ui/FramedModule";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Pill } from "@/components/ui/Pill";
import { SectionShell } from "@/components/ui/SectionShell";
import { PLAN_LIST, PLAN_ROW_LABELS, PLAN_ROW_ORDER, signupHref, type Plan } from "@/lib/plans";
import { premiumPlanPath, stripePaymentsLive } from "@/lib/stripe/public";
import { planRowAllowedForMarketing } from "@/lib/plans-implemented";
import { Reveal } from "./Reveal";

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <span aria-label="Incluido">✔</span>;
  if (value === false) return <span aria-label="No incluido" className="text-[var(--ds-mute)]">—</span>;
  return <>{value}</>;
}

function PlanCard({ plan, index, beta = false }: { plan: Plan; index: number; beta?: boolean }) {
  const featured = plan.id === "plus";
  const paymentsLive = stripePaymentsLive();
  const paidLocked = beta && !paymentsLive && plan.id !== "free";
  const paidLive = paymentsLive && plan.id !== "free";
  return (
    <Reveal delay={index * 0.1} className="h-full">
      <FramedModule
        as="article"
        title={plan.name}
        accent={featured}
        className="flex h-full flex-col"
        bodyClassName="flex flex-1 flex-col"
      >
        <div className="mb-3 h-[26px]">{plan.badge ? <Pill variant="lime">{plan.badge}</Pill> : null}</div>
        <p className="tnum font-heading text-5xl font-light">
          {plan.priceMonthlyEur} €
          <span className="ml-1 text-base text-[var(--ds-mute)]">{plan.priceMonthlyEur === 0 ? "" : "/mes"}</span>
        </p>
        <p className="mt-3 text-sm text-[var(--ds-mute)]">{plan.tagline}</p>
        <ul className="mt-6 flex-1 space-y-3 text-sm">
          {PLAN_ROW_ORDER.filter(
            (k) => planRowAllowedForMarketing(k) && plan.rows[k] !== false
          ).map((k) => (
            <li key={k} className="flex gap-3">
              <span aria-hidden="true" className="mt-2 h-px w-3 shrink-0 bg-[var(--ds-accent-line)]" />
              <span>
                <span className="text-[var(--ds-mute)]">{PLAN_ROW_LABELS[k]}: </span>
                {plan.rows[k] === true ? "Incluido" : String(plan.rows[k])}
              </span>
            </li>
          ))}
        </ul>
        {paidLocked ? (
          <div className="mt-8">
            <span
              className="inline-flex w-full items-center justify-center rounded-full border border-[var(--ds-line-strong)] px-4 py-2.5 text-sm text-[var(--ds-mute)]"
              aria-disabled="true"
            >
              Próximamente
            </span>
          </div>
        ) : paidLive ? (
          <Button
            href={premiumPlanPath(plan.id as "starter" | "plus")}
            variant={featured ? "primary" : "secondary"}
            arrow
            className="mt-8 w-full"
          >
            Suscribirse — {plan.priceMonthlyEur} €/mes
          </Button>
        ) : (
          <Button href={signupHref(plan.id)} variant={featured ? "primary" : "secondary"} arrow className="mt-8 w-full">
            {plan.id === "free" ? "Empieza gratis" : `Elegir ${plan.name}`}
          </Button>
        )}
      </FramedModule>
    </Reveal>
  );
}

export function PricingSection({
  heading = true,
  withTable = false,
  headingLevel = 2,
  beta = false,
}: {
  heading?: boolean;
  withTable?: boolean;
  headingLevel?: 1 | 2;
  beta?: boolean;
}) {
  const H = headingLevel === 1 ? "h1" : "h2";
  return (
    <SectionShell variant="light" id="precios" labelledBy="pricing-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_16rem] lg:gap-14">
        <div>
          {heading ? (
            <Reveal>
              <div className="mb-14 max-w-2xl">
                <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Planes</p>
                <H id="pricing-title" className="font-heading text-headline font-light">
                  Empieza gratis y mejora cuando lo necesites
                </H>
                <p className="mt-4 text-[var(--ds-mute)]">
                  El plan Gratis es una vista previa con límites claros. Suscripción mensual en planes de pago, sin
                  permanencia. Cancela cuando quieras y conserva el acceso hasta el final del periodo pagado.
                </p>
              </div>
            </Reveal>
          ) : (
            <span id="pricing-title" className="sr-only">
              Planes
            </span>
          )}
          <div className="grid gap-8 md:grid-cols-3">
            {PLAN_LIST.map((p, i) => (
              <PlanCard key={p.id} plan={p} index={i} beta={beta} />
            ))}
          </div>
        </div>
        <Reveal delay={0.2} className="hidden lg:block">
          <div className="sticky top-28">
            <ImageSlot id="edificio-moderno" ratio="4/5" bordered sizes="256px" />
          </div>
        </Reveal>
      </div>

      {withTable ? (
        <div className="mt-20 overflow-x-auto" role="region" aria-label="Comparativa de planes" tabIndex={0}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Comparativa de planes</caption>
            <thead>
              <tr className="border-b border-[var(--ds-line-strong)]">
                <th scope="col" className="py-4 pr-4 font-medium">
                  Funcionalidad
                </th>
                {PLAN_LIST.map((p) => (
                  <th key={p.id} scope="col" className="px-4 py-4 font-medium">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PLAN_ROW_ORDER.filter((k) => planRowAllowedForMarketing(k)).map((k) => (
                <tr key={k} className="border-b border-[var(--ds-line)]">
                  <th scope="row" className="py-4 pr-4 font-normal text-[var(--ds-mute)]">
                    {PLAN_ROW_LABELS[k]}
                  </th>
                  {PLAN_LIST.map((p) => (
                    <td key={p.id} className="tnum px-4 py-4">
                      <Cell value={p.rows[k]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="mt-8 text-xs text-[var(--ds-mute)]">
        Precios con impuestos aplicables. Los límites de cada plan pueden ajustarse; consulta las condiciones en los{" "}
        términos.
      </p>
    </SectionShell>
  );
}
