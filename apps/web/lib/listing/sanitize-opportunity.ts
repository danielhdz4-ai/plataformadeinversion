import { canVerifyDiscount } from "@pi/engine/verify";
import { shouldPublishCpValuation, isNonStandardValuationTypology } from "@pi/engine/gate";
import { impliedDiscountFromValuation } from "@/lib/listing/showcase-surface-policy";

export type OpportunityFieldSanitizeInput = {
  price: number;
  sqm?: number | null;
  title?: string | null;
  propertyKind?: string | null;
  valuationMid?: number | null;
  valuationLow?: number | null;
  valuationHigh?: number | null;
  discountConservativePct?: number | null;
  discountPct?: number | null;
  discountVerified?: boolean;
  valuationConfidence?: string | null;
  dataConfidence?: string | null;
  needsReview?: boolean;
  operationsCount?: number | null;
  comparablesCount?: number;
  esEstimado?: boolean;
  opportunityScore?: number | null;
  displayRoiPct?: number | null;
};

type SanitizedOut = OpportunityFieldSanitizeInput & {
  discountPct?: number | null;
  valuationLow?: number | null;
  valuationHigh?: number | null;
};

/** Alinea campos públicos con G2/G3/G4 aunque la fila en DB esté desactualizada. */
export function sanitizeOpportunityFields<T extends OpportunityFieldSanitizeInput>(row: T): T & SanitizedOut {
  const price = row.price;
  const sqm = row.sqm ?? null;
  const disc =
    row.discountConservativePct ?? row.discountPct ?? null;
  const valuationMid = row.valuationMid ?? null;

  const publish = shouldPublishCpValuation({
    sqm,
    title: row.title,
    propertyKind: row.propertyKind,
    operationsCount: row.operationsCount ?? null,
    esEstimado: row.esEstimado ?? false,
    comparablesCount: row.comparablesCount ?? 0,
  });

  let valuationLow = row.valuationLow ?? null;
  let valuationHigh = row.valuationHigh ?? null;
  let outMid = valuationMid;
  let outDisc = disc;
  let verified = Boolean(row.discountVerified);

  if (!publish.publish || isNonStandardValuationTypology(row.title, row.propertyKind)) {
    outMid = null;
    valuationLow = null;
    valuationHigh = null;
    outDisc = null;
    verified = false;
  }

  if (verified && outMid != null) {
    const implied = impliedDiscountFromValuation(price, outMid);
    if (implied != null) outDisc = implied;
  }

  const vConf =
    row.valuationConfidence === "A" || row.valuationConfidence === "B"
      ? row.valuationConfidence
      : row.valuationConfidence === "high"
        ? "A"
        : row.valuationConfidence === "medium"
          ? "B"
          : "C";

  const dataC =
    row.dataConfidence === "A" || row.dataConfidence === "B" || row.dataConfidence === "C"
      ? row.dataConfidence
      : null;

  if (
    outMid != null &&
    !canVerifyDiscount({
      sqm,
      title: row.title,
      propertyKind: row.propertyKind,
      operationsCount: row.operationsCount ?? null,
      esEstimado: row.esEstimado ?? false,
      comparablesCount: row.comparablesCount ?? 0,
      price,
      valuationMid: outMid,
      valuationConfidence: vConf,
      dataConfidence: dataC,
      needsReview: row.needsReview,
      discountConservativePct: outDisc,
    })
  ) {
    verified = false;
  }

  if (!verified) {
    outDisc = null;
  }

  let score = row.opportunityScore ?? null;
  if (score != null && score >= 85 && (row.displayRoiPct == null || row.displayRoiPct <= 0)) {
    score = null;
  }
  if (score != null && score >= 85 && !verified) {
    score = Math.min(score, 84);
  }

  const out = {
    ...row,
    valuationMid: outMid,
    valuationLow,
    valuationHigh,
    discountPct: outDisc,
    discountConservativePct: outDisc,
    discountVerified: verified,
    opportunityScore: score,
  };
  return out;
}