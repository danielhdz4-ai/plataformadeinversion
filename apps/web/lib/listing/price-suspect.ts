/** Precios redondos usados como placeholder en portales (G7b / Chollos). */
export const PLACEHOLDER_ROUND_PRICES = [1, 15_000, 19_000, 20_000] as const;

export function isPriceSuspect(price: number): boolean {
  if (!Number.isFinite(price)) return true;
  return (PLACEHOLDER_ROUND_PRICES as readonly number[]).includes(price);
}
