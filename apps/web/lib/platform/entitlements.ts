import { PLANS, type PlanId } from "@/lib/plans";

/** Lo que puede hacer cada cuenta según su plan (fuente de verdad para UI y API). */
export type Entitlements = {
  planId: PlanId;
  planName: string;
  /** Vista previa: Gratis o sin sesión con acceso abierto. */
  previewMode: boolean;
  isPaid: boolean;
  loggedIn: boolean;
  /** Máximo de oportunidades visibles en el escaparate; null = sin tope. */
  showcaseLimit: number | null;
  canViewFullListing: boolean;
  /** Enlace al anuncio en Idealista, Fotocasa, etc. */
  canViewSourcePortal: boolean;
  /** Resúmenes de mercado completos (comparables, INE, notariado). */
  canViewMarketAnalysis: boolean;
  canUseAiAnalysis: boolean;
  canExportListings: boolean;
  canRunFullScan: boolean;
  /** Dibujar polígono libre en el radar (premium). */
  canDrawScanZone: boolean;
  /** Centrar radar en tu ubicación GPS (premium). */
  canUseScanNearMe: boolean;
};

export function entitlementsFor(planId: PlanId, opts?: { loggedIn?: boolean }): Entitlements {
  const plan = PLANS[planId];
  const isPaid = planId !== "free";
  const loggedIn = opts?.loggedIn ?? false;

  return {
    planId,
    planName: plan.name,
    previewMode: !isPaid,
    isPaid,
    loggedIn,
    showcaseLimit: plan.limits.showcaseListings,
    canViewFullListing: plan.features.fullListingDetail,
    canViewSourcePortal: isPaid,
    canViewMarketAnalysis: isPaid,
    canUseAiAnalysis: (plan.limits.aiAnalysesPerMonth ?? 0) > 0,
    canExportListings: isPaid,
    canRunFullScan: loggedIn && (isPaid || (plan.limits.scansPerMonth ?? 0) > 0),
    canDrawScanZone: isPaid,
    canUseScanNearMe: isPaid,
  };
}

/** Quita datos que solo deben ver planes de pago. */
export function redactSourceUrl<T extends { sourceUrl?: string | null; source_url?: string | null }>(
  row: T,
  ent: Entitlements
): T {
  if (ent.canViewSourcePortal) return row;
  const next = { ...row } as T & { sourceUrl?: string | null; source_url?: string | null };
  if ("sourceUrl" in next) next.sourceUrl = null;
  if ("source_url" in next) next.source_url = null;
  return next as T;
}

export function applyShowcaseLimit<T>(items: T[], ent: Entitlements): { items: T[]; totalHidden: number } {
  const cap = ent.showcaseLimit;
  if (cap == null || items.length <= cap) return { items, totalHidden: 0 };
  return { items: items.slice(0, cap), totalHidden: items.length - cap };
}