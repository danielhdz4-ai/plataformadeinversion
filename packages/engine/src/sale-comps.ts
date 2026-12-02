import { kindsCompatible } from "./property-kind-group.js";

export type SaleCompInput = {
  id?: string;
  price: number;
  sqm: number | null;
  propertyKind: string | null;
};

/** Filtra comps para valoración (misma tipología, ±30 % m², excluye self). */
export function selectSaleComps(
  targetId: string,
  targetSqm: number | null,
  targetKind: string | null,
  pool: SaleCompInput[],
  minCount = 4,
  sqmTolerance = 0.3
): SaleCompInput[] {
  const tol = targetSqm != null && targetSqm > 0 ? sqmTolerance : 1;
  const filtered = pool.filter((c) => {
    if (c.id && c.id === targetId) return false;
    if (c.price <= 0 || c.sqm == null || c.sqm <= 0) return false;
    if (!kindsCompatible(targetKind, c.propertyKind)) return false;
    if (targetSqm != null && targetSqm > 0) {
      const lo = targetSqm * (1 - tol);
      const hi = targetSqm * (1 + tol);
      if (c.sqm < lo || c.sqm > hi) return false;
    }
    return true;
  });
  return filtered.length >= minCount ? filtered : [];
}