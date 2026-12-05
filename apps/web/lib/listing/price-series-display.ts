/** Serie con varianza real (no relleno plano). */
export function priceSeriesIsDisplayable(points: { y: number }[]): boolean {
  const ys = points.map((p) => p.y).filter((y) => Number.isFinite(y));
  if (ys.length < 2) return false;
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  if (max === min) return false;
  const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
  const variance = ys.reduce((s, y) => s + (y - mean) ** 2, 0) / ys.length;
  return variance > 0.01;
}