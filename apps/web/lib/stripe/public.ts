import type { PlanId } from "@/lib/plans";

/** Cobro con tarjeta activo (clave pública en el build de Vercel). */
export function stripePaymentsLive(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim());
}

export function premiumPlanPath(plan: Exclude<PlanId, "free">): string {
  return `/app/premium?plan=${plan}`;
}

export function loginThenPremiumPath(plan: Exclude<PlanId, "free">): string {
  return `/iniciar-sesion?next=${encodeURIComponent(premiumPlanPath(plan))}`;
}