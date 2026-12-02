import { propertyKindGroup } from "./property-kind-group.js";

/** Comprime colas para evitar saturación 92–100 (F4). */
export function calibrateRankingScore(scoreAdjusted: number, needsReview: boolean): number {
  if (needsReview) return Math.min(scoreAdjusted, 52);
  const x = Math.max(0, Math.min(100, scoreAdjusted));
  return Math.round(Math.min(88, 22 + x * 0.68));
}

export type CohortKey = string;

export function cohortKey(ccaa: string | null, propertyKind: string | null): CohortKey {
  const region = (ccaa ?? "unknown").slice(0, 24);
  const kind = propertyKindGroup(propertyKind);
  return `${region}::${kind}`;
}

/**
 * Reescala scores dentro de una cohorte (provincia × tipología) hacia mediana ~45.
 */
export function percentileWithinCohort(
  score: number,
  cohortScores: number[]
): number {
  if (cohortScores.length < 8) return score;
  const sorted = [...cohortScores].sort((a, b) => a - b);
  const below = sorted.filter((s) => s < score).length;
  const pct = (below / sorted.length) * 100;
  return Math.round(25 + pct * 0.55);
}