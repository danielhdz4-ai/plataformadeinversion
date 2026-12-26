/**
 * Única fuente de verdad de planes, precios y límites.
 * La consumen la web pública, la plataforma y el middleware de permisos.
 * Los límites son provisionales hasta calibrar el coste de IA y consultas.
 */

export type PlanId = "free" | "starter" | "plus";

/** `null` = ilimitado. */
export type PlanLimits = {
  showcaseListings: number | null;
  scansPerMonth: number | null;
  savedListings: number | null;
  alerts: number | null;
  aiAnalysesPerMonth: number | null;
};

export type PlanFeatures = {
  fullShowcase: boolean;
  fullListingDetail: boolean;
  priceHistory: boolean;
  fullCalculator: boolean;
  savedScenarios: boolean;
  dailyAlerts: boolean;
  roomRental: boolean;
  censusDetail: boolean;
  lightCrm: boolean;
  pdfReport: boolean;
};

export type Plan = {
  id: PlanId;
  name: string;
  priceMonthlyEur: number;
  tagline: string;
  badge?: string;
  limits: PlanLimits;
  features: PlanFeatures;
  /** Texto de cada fila de la tabla comparativa (clave = `PlanRowKey`). */
  rows: Record<PlanRowKey, string | boolean>;
};

export type PlanRowKey =
  | "showcase"
  | "detail"
  | "scans"
  | "calculator"
  | "saved"
  | "alerts"
  | "rooms"
  | "ai"
  | "census"
  | "crm"
  | "pdf";

export const PLAN_ROW_LABELS: Record<PlanRowKey, string> = {
  showcase: "Escaparate nacional",
  detail: "Ficha de oportunidad",
  scans: "Scans por zona (radar)",
  calculator: "Calculadora buy-to-let",
  saved: "Guardados",
  alerts: "Alertas por email",
  rooms: "Alquiler por habitaciones",
  ai: "Análisis IA del anuncio",
  census: "Datos notariales / INE por sección censal",
  crm: "Seguimiento de contactos",
  pdf: "Exportación de ficha",
};

export const PLAN_ROW_ORDER: PlanRowKey[] = [
  "showcase",
  "detail",
  "scans",
  "calculator",
  "saved",
  "alerts",
  "rooms",
  "ai",
  "census",
  "crm",
  "pdf",
];

/** Tope de fichas del plan Gratis (fuente única para copy y límites). */
export const FREE_SHOWCASE_LIMIT = 48;

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Gratis",
    priceMonthlyEur: 0,
    tagline: "Vista previa: conoce la plataforma con límites claros.",
    limits: {
      showcaseListings: FREE_SHOWCASE_LIMIT,
      scansPerMonth: 1,
      savedListings: 5,
      alerts: 0,
      aiAnalysesPerMonth: 0,
    },
    features: {
      fullShowcase: false,
      fullListingDetail: false,
      priceHistory: false,
      fullCalculator: false,
      savedScenarios: false,
      dailyAlerts: false,
      roomRental: false,
      censusDetail: false,
      lightCrm: false,
      pdfReport: false,
    },
    rows: {
      showcase: "Vista previa (48 · algunas bloqueadas)",
      detail: "Vista previa sin ficha completa",
      scans: "1 al mes",
      calculator: "Básica",
      saved: "5",
      alerts: false,
      rooms: false,
      ai: false,
      census: false,
      crm: false,
      pdf: false,
    },
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthlyEur: 29,
    tagline: "Para invertir con método y sin perder tiempo.",
    limits: {
      showcaseListings: null,
      scansPerMonth: 15,
      savedListings: 100,
      alerts: 3,
      aiAnalysesPerMonth: 10,
    },
    features: {
      fullShowcase: true,
      fullListingDetail: true,
      priceHistory: false,
      fullCalculator: true,
      savedScenarios: false,
      dailyAlerts: false,
      roomRental: false,
      censusDetail: false,
      lightCrm: false,
      pdfReport: false,
    },
    rows: {
      showcase: "Completo",
      detail: "Completa con score desglosado",
      scans: "15 al mes",
      calculator: "Completa",
      saved: "100",
      alerts: "3 alertas",
      rooms: false,
      ai: "10 al mes",
      census: "Resumen",
      crm: false,
      pdf: false,
    },
  },
  plus: {
    id: "plus",
    name: "Plus",
    priceMonthlyEur: 39,
    tagline: "Para quien invierte de forma recurrente.",
    badge: "Más completo",
    limits: {
      showcaseListings: null,
      scansPerMonth: null,
      savedListings: null,
      alerts: null,
      aiAnalysesPerMonth: 100,
    },
    features: {
      fullShowcase: true,
      fullListingDetail: true,
      priceHistory: true,
      fullCalculator: true,
      savedScenarios: true,
      dailyAlerts: false,
      roomRental: false,
      censusDetail: true,
      lightCrm: false,
      pdfReport: false,
    },
    rows: {
      showcase: "Completo",
      detail: "Completa con evolución de valoración",
      scans: "Ilimitados",
      calculator: "Completa + escenarios guardados",
      saved: "Ilimitados",
      alerts: "Ilimitadas (resumen semanal)",
      rooms: false,
      ai: "100 al mes",
      census: "Sección censal cuando hay dato INE",
      crm: false,
      pdf: false,
    },
  },
};

export const PLAN_LIST: Plan[] = [PLANS.free, PLANS.starter, PLANS.plus];

export function isPlanId(value: string | null | undefined): value is PlanId {
  return value === "free" || value === "starter" || value === "plus";
}

/** Plan de la query `?plan=`; «gratis» se acepta como alias de `free`. */
export function parsePlanParam(value: string | null | undefined): PlanId | null {
  if (!value) return null;
  const v = value.toLowerCase();
  if (v === "gratis") return "free";
  return isPlanId(v) ? v : null;
}

export function signupHref(plan: PlanId): string {
  return plan === "free" ? "/registro" : `/registro?plan=${plan}`;
}
