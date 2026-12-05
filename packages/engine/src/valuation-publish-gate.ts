/**
 * Reglas de publicación de valoración CP/notariado (PR 4A).
 * Sin muestra suficiente o tipología no estándar → no publicar valoración ni descuento.
 */

export const MIN_NOTARY_OPS_FOR_PUBLISH = 15;
export const MIN_COMPS_WITHOUT_OPS = 6;

const NON_STANDARD_TYPOLOGY =
  /(?:^|[\s,])(?:rural|finca|rustic[aí]?|parcela|solar|huerta|monte|labranza|casa\s+rural)(?:[\s,]|$)/i;

const NON_STANDARD_KIND = new Set([
  "land",
  "plot",
  "garage",
  "storage",
  "parking",
  "office",
  "warehouse",
  "local",
  "nave",
  "terreno",
]);

export function isNonStandardValuationTypology(
  title?: string | null,
  propertyKind?: string | null
): boolean {
  const t = `${title ?? ""}`.trim();
  if (t && NON_STANDARD_TYPOLOGY.test(t)) return true;
  if (propertyKind) {
    const pk = propertyKind.toLowerCase().trim();
    if (NON_STANDARD_KIND.has(pk)) return true;
    if (/rustic|rural|finca|terreno|solar|parcela/.test(pk)) return true;
  }
  return false;
}

export type PublishCpValuationInput = {
  sqm: number | null;
  title?: string | null;
  propertyKind?: string | null;
  operationsCount?: number | null;
  esEstimado?: boolean;
  comparablesCount?: number;
};

export type PublishCpValuationResult = {
  publish: boolean;
  reason: "sqm" | "sqm_large" | "typology" | "insufficient_sample" | null;
};

/** ¿Podemos mostrar valoración/descuento basados en estadística del CP? */
export function shouldPublishCpValuation(input: PublishCpValuationInput): PublishCpValuationResult {
  if (input.sqm == null || input.sqm < 20) {
    return { publish: false, reason: "sqm" };
  }
  const comps = input.comparablesCount ?? 0;
  if (isNonStandardValuationTypology(input.title, input.propertyKind)) {
    return { publish: false, reason: "typology" };
  }
  if (input.sqm > 400 && comps < MIN_COMPS_WITHOUT_OPS) {
    return { publish: false, reason: "sqm_large" };
  }
  const ops = input.operationsCount ?? 0;
  if (comps < MIN_COMPS_WITHOUT_OPS && ops < MIN_NOTARY_OPS_FOR_PUBLISH) {
    return { publish: false, reason: "insufficient_sample" };
  }
  if (input.esEstimado && ops < MIN_NOTARY_OPS_FOR_PUBLISH && comps < MIN_COMPS_WITHOUT_OPS) {
    return { publish: false, reason: "insufficient_sample" };
  }
  return { publish: true, reason: null };
}

/** Copy «valorada en»: solo confianza media/alta (equivalente ≥ B). */
export function canUseValoradaEnHeadline(confidence: "high" | "medium" | "low"): boolean {
  return confidence === "high" || confidence === "medium";
}