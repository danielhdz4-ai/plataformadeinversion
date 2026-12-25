import { Button } from "@/components/ui/Button";
import { premiumPlanPath, stripePaymentsLive } from "@/lib/stripe/public";

type Props = {
  /** Barra intermedia (compacta) o bloque ancho antes de precios. */
  variant?: "compact" | "featured";
};

export function LandingConversionStrip({ variant = "featured" }: Props) {
  const paymentsLive = stripePaymentsLive();
  const shell =
    variant === "compact"
      ? "py-8"
      : "py-14 border-y border-white/10";
  const box =
    variant === "compact"
      ? "rounded-xl border border-lime-400/25 bg-lime-400/5 px-6 py-5"
      : "rounded-2xl border border-lime-400/30 bg-gradient-to-br from-lime-400/10 to-transparent px-8 py-10 sm:px-10";

  return (
    <section className={`ds ds-dark ${shell}`} aria-labelledby="landing-conversion-strip">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className={`flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between ${box}`}>
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-lime-300/90 uppercase">Prueba · Suscripción</p>
            <h2 id="landing-conversion-strip" className="mt-2 font-heading text-2xl font-light text-white sm:text-3xl">
              Empieza gratis hoy. Escala con Stripe cuando lo necesites.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
              Plan Gratis sin tarjeta: escaparate real, score y un escaneo al mes. Starter y Plus desbloquean escáner
              amplio, alertas email y comparables avanzados — pago mensual seguro con tarjeta vía Stripe.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:shrink-0">
            <Button href="/registro" size="lg">
              Empieza gratis
            </Button>
            {paymentsLive ? (
              <>
                <Button href={premiumPlanPath("starter")} size="lg" variant="secondary" arrow>
                  Starter — suscribirse
                </Button>
                <Button href={premiumPlanPath("plus")} size="lg" variant="secondary">
                  Plus
                </Button>
              </>
            ) : (
              <Button href="/precios" size="lg" variant="secondary" arrow>
                Ver planes y precios
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}