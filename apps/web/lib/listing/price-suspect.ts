/** Precios redondos usados como placeholder en portales o piso de filtro (G7b). */
export const PLACEHOLDER_ROUND_PRICES = [1, 15_000] as const;

export function isPriceSuspect(price: number): boolean {
  if (!Number.isFinite(price)) return true;
  return (PLACEHOLDER_ROUND_PRICES as readonly number[]).includes(price);
}