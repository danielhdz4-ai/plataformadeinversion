import type { PlanFeatures, PlanRowKey } from "@/lib/plans";

/** Lo que existe hoy en producto (Prompt 22 §1.5). false = no prometer en tabla de pago. */
export const PLAN_FEATURE_IMPLEMENTED: PlanFeatures = {
  fullShowcase: true,
  fullListingDetail: true,
  priceHistory: true,
  fullCalculator: true,
  savedScenarios: true,
  /** Digest diario/semanal vía `/api/cron/alerts` + UI `/app/alertas`. */
  dailyAlerts: true,
  roomRental: false,
  censusDetail: true,
  lightCrm: false,
  pdfReport: false,
};

/** Filas de la tabla comparativa visibles en /precios y /app/premium. */
export const PLAN_ROW_IMPLEMENTED: Record<PlanRowKey, boolean> = {
  showcase: true,
  detail: true,
  scans: true,
  calculator: true,
  saved: true,
  alerts: true,
  rooms: false,
  ai: true,
  census: true,
  crm: false,
  pdf: false,
};

export function planRowAllowedForMarketing(key: PlanRowKey): boolean {
  return PLAN_ROW_IMPLEMENTED[key];
}