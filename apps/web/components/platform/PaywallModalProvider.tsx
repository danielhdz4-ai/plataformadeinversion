"use client";

import { Modal } from "@/components/ui/Modal";
import { StripeCheckoutButton } from "@/components/app/StripeCheckoutButton";
import type { PlanId } from "@/lib/plans";
import { PLANS } from "@/lib/plans";
import { stripePaymentsLive } from "@/lib/stripe/public";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type PaywallFeature =
  | "portal_link"
  | "listing_analyze"
  | "showcase_teaser"
  | "scan_draw_zone"
  | "scan_near_me";

const FEATURE_COPY: Record<
  PaywallFeature,
  { title: string; description: string; bullets: string[] }
> = {
  portal_link: {
    title: "Enlace al portal original",
    description:
      "Abre el anuncio en Fotocasa, Kelify, pisos.com u otro portal para contactar o reservar visita. Incluido en Starter y Plus.",
    bullets: [
      "Enlace directo al anuncio en el portal",
      "Ficha completa con mercado y comparables",
      "Escaparate nacional completo",
    ],
  },
  showcase_teaser: {
    title: "Desbloquea esta oportunidad",
    description:
      "En Gratis ves el mercado con algunas fichas bloqueadas. Con Starter o Plus accedes al contacto, análisis completo y enlaces a portales.",
    bullets: [
      "Todas las oportunidades visibles",
      "Score, valoración y rentabilidad sin blur",
      "Radar con dibujo de zona y GPS",
    ],
  },
  scan_draw_zone: {
    title: "Dibujar zona en el radar",
    description: "Delimita polígonos libres sobre el mapa para barrer barrios irregulares o manzanas concretas.",
    bullets: ["Polígono personalizado", "Historial de búsquedas", "Ranking ROI en la zona"],
  },
  scan_near_me: {
    title: "Radar cerca de mí",
    description: "Centra el área de búsqueda en tu ubicación actual para oportunidades a pocos minutos de distancia.",
    bullets: ["Geolocalización en un clic", "Ajuste de radio en mapa", "Mismos portales y datos notariales"],
  },
  listing_analyze: {
    title: "Analizar oportunidad",
    description:
      "Ficha completa con score desglosado, rentabilidad, valoración notarial, mapa y hasta 10 análisis IA al mes (Starter).",
    bullets: [
      "Ficha de inversión completa",
      "Calculadora de compra para alquilar",
      "Exportación y guardados ampliados",
    ],
  },
};

type PaywallModalContextValue = {
  openPaywall: (feature: PaywallFeature) => void;
};

const PaywallModalContext = createContext<PaywallModalContextValue | null>(null);

export function PaywallModalProvider({ children }: { children: ReactNode }) {
  const ent = useEntitlements();
  const entRef = useRef(ent);
  useEffect(() => {
    entRef.current = ent;
    if (ent.isPaid && !ent.loading) {
      setFeature(null);
    }
  }, [ent]);
  const [feature, setFeature] = useState<PaywallFeature | null>(null);
  const openPaywall = useCallback((f: PaywallFeature) => {
    const e = entRef.current;
    if (e.loading) return;
    if (e.isPaid) return;
    setFeature(f);
  }, []);
  const close = useCallback(() => setFeature(null), []);
  const copy = feature ? FEATURE_COPY[feature] : null;
  const defaultPlan: PlanId = "starter";

  const value = useMemo(() => ({ openPaywall }), [openPaywall]);

  return (
    <PaywallModalContext.Provider value={value}>
      {children}
      <Modal open={feature != null} onClose={close} title={copy?.title ?? "Suscripción"} className="max-w-lg">
        {copy && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-muted">{copy.description}</p>
            <ul className="space-y-2 text-[13px] text-ink">
              {copy.bullets.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="text-lime" aria-hidden>
                    ✓
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-xl border border-line bg-deep px-4 py-3 text-sm text-ink">
              <span className="font-semibold text-lime">{PLANS.starter.name}</span> —{" "}
              {PLANS.starter.priceMonthlyEur} €/mes{" "}
              <span className="text-ink-muted">· cancela cuando quieras</span>
            </div>
            {ent.loading ? (
              <p className="text-center text-sm text-ink-muted">Comprobando tu plan…</p>
            ) : !ent.loggedIn ? (
              <div className="space-y-3">
                <Link
                  href={`/iniciar-sesion?next=${encodeURIComponent(`/app/premium?plan=${defaultPlan}`)}`}
                  className="btn btn-primary block w-full text-center"
                >
                  Iniciar sesión para suscribirte
                </Link>
                <p className="text-center text-[11px] text-ink-muted">
                  ¿Sin cuenta?{" "}
                  <Link href="/registro" className="font-semibold text-lime underline underline-offset-2">
                    Regístrate gratis
                  </Link>{" "}
                  y vuelve aquí para pagar con Stripe.
                </p>
              </div>
            ) : ent.isPaid ? (
              <div className="space-y-3">
                <p className="text-center text-sm text-ink">
                  Tu plan <span className="font-semibold text-lime">{ent.planName}</span> ya incluye esta
                  función. El aviso fue un error de sincronización al cargar la página.
                </p>
                <button type="button" onClick={close} className="btn btn-primary w-full">
                  Entendido
                </button>
              </div>
            ) : stripePaymentsLive() ? (
              <div className="space-y-3">
                <StripeCheckoutButton
                  planId={defaultPlan}
                  label={`Suscribirse a ${PLANS.starter.name} — ${PLANS.starter.priceMonthlyEur} €/mes`}
                  className="btn btn-primary block w-full text-center disabled:opacity-50"
                />
                <Link
                  href={`/app/premium?plan=${defaultPlan}`}
                  className="block text-center text-xs font-semibold text-lime underline underline-offset-2"
                >
                  Comparar Starter y Plus
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <Link href={`/app/premium?plan=${defaultPlan}`} className="btn btn-primary block w-full text-center">
                  Ver planes
                </Link>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PaywallModalContext.Provider>
  );
}

export function usePaywallModal(): PaywallModalContextValue {
  const ctx = useContext(PaywallModalContext);
  if (!ctx) {
    return {
      openPaywall: () => {
        window.location.href = "/app/premium?plan=starter";
      },
    };
  }
  return ctx;
}