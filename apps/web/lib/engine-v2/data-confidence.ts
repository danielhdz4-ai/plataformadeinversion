/**
 * Vocabulario único A/B/C (B1). Mapeo legacy high/medium/low en un solo sitio.
 */
export type DataConfidenceLetter = "A" | "B" | "C";

export function normalizeDataConfidenceLetter(
  raw: string | null | undefined
): DataConfidenceLetter | null {
  if (raw == null || !String(raw).trim()) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === "a" || s === "high" || s === "alta") return "A";
  if (s === "b" || s === "medium" || s === "media") return "B";
  if (s === "c" || s === "low" || s === "baja") return "C";
  return null;
}

export function dataConfidenceMeetsMin(
  raw: string | null | undefined,
  min: DataConfidenceLetter = "B"
): boolean {
  const letter = normalizeDataConfidenceLetter(raw);
  if (letter == null) return false;
  const rank = { A: 3, B: 2, C: 1 };
  return rank[letter] >= rank[min];
}