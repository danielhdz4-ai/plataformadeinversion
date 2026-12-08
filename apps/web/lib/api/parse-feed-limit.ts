const DEFAULT = 100;
const MAX = 100;

/** Límite de feed: entero ≥1; valores > MAX se recortan (sin 400). */
export function parseFeedLimitParam(
  raw: string | null,
  opts?: { defaultLimit?: number; max?: number }
): number | { error: string } {
  const def = opts?.defaultLimit ?? DEFAULT;
  const max = opts?.max ?? MAX;
  if (raw == null || raw === "") return def;
  const n = Number(raw);
  if (!Number.isFinite(n) || Math.floor(n) !== n || n < 1) {
    return { error: "limit must be a positive integer" };
  }
  return Math.min(n, max);
}

export const FEED_LIMIT_MAX = MAX;