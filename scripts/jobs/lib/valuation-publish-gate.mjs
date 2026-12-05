/** Espejo de @pi/engine valuation-publish-gate (jobs Node sin build). */

export const MIN_NOTARY_OPS_FOR_PUBLISH = 15;
export const MIN_COMPS_WITHOUT_OPS = 6;

const NON_STANDARD_TYPOLOGY =
  /(?:^|[\s,])(?:rural|finca|rustic[aí]?|parcela|solar|huerta|monte|labranza|casa\s+rural)(?:[\s,]|$)/i;

export function isNonStandardValuationTypology(title, propertyKind) {
  const t = `${title ?? ""}`.trim();
  if (t && NON_STANDARD_TYPOLOGY.test(t)) return true;
  if (propertyKind) {
    const pk = String(propertyKind).toLowerCase().trim();
    if (/rustic|rural|finca|terreno|solar|parcela/.test(pk)) return true;
  }
  return false;
}

export function shouldPublishCpValuation(input) {
  if (input.sqm == null || input.sqm < 20) return { publish: false, reason: "sqm" };
  const comps = input.comparablesCount ?? 0;
  if (input.sqm > 400 && comps < MIN_COMPS_WITHOUT_OPS) return { publish: false, reason: "sqm_large" };
  if (isNonStandardValuationTypology(input.title, input.propertyKind)) {
    return { publish: false, reason: "typology" };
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