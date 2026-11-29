/**
 * ROI mostrable en UI — solo con alquiler respaldado.
 *
 * La renta se coteja con €/m²/mes reales. Un ROI con confianza baja (sin referencia
 * del CP) no se presenta como rentabilidad: es una suposición provincial.
 */
export function grossRoiForDisplay(
  roiPct: number | null | undefined,
  rentConfidence: string | null | undefined,
  comparablesCount: number | null | undefined,
  rentBasis?: "comparables" | "cp" | "province" | "none" | null
): number | null {
  if (roiPct == null || !Number.isFinite(roiPct)) return null;
  const conf = String(rentConfidence ?? "").toLowerCase();
  const comps = comparablesCount ?? 0;
  const basis = rentBasis ?? null;
  if (basis === "comparables") return conf !== "low" ? roiPct : null;
  /** Referencia del propio CP: defendible. */
  if (basis === "cp") return roiPct;
  /** Solo provincial: sin barrio no hay rentabilidad que proclamar. */
  if (basis === "province" || basis === "none") return null;
  /** Sin datos de renta nuevos: comportamiento anterior (comparables sólidos). */
  if (conf === "high" && comps >= 3) return roiPct;
  if (conf === "medium" && comps >= 6) return roiPct;
  return null;
}
