const REF_SQM = 90;
/** Elasticidad log-log por defecto (shrinkage provincial pendiente). */
export const SIZE_ELASTICITY_BETA = 0.14;
const BETA = SIZE_ELASTICITY_BETA;

/**
 * Valor implícito desde €/m² mediano de comps más pequeños → amortigua en superficies grandes.
 * Evita producto lineal €/m²×m² en chalets (E4).
 */
export function valueFromMedianPerM2(medianEurM2: number, sqm: number): number {
  if (!Number.isFinite(medianEurM2) || medianEurM2 <= 0 || sqm <= 0) return 0;
  const damp = Math.pow(sqm / REF_SQM, -BETA);
  return medianEurM2 * sqm * damp;
}

export function bandFromMedianPerM2(
  lowPerM2: number,
  midPerM2: number,
  highPerM2: number,
  sqm: number
): { low: number; mid: number; high: number } {
  return {
    low: Math.round(valueFromMedianPerM2(lowPerM2, sqm)),
    mid: Math.round(valueFromMedianPerM2(midPerM2, sqm)),
    high: Math.round(valueFromMedianPerM2(highPerM2, sqm)),
  };
}