import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";

export type FeedCursor = { score: number; id: string; rank?: number };

export function encodeFeedCursor(c: FeedCursor): string {
  return Buffer.from(JSON.stringify(c), "utf8").toString("base64url");
}

export function decodeFeedCursor(raw: string | null): FeedCursor | { error: string } {
  if (!raw) return { error: "cursor required" };
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const o = JSON.parse(json) as FeedCursor;
    if (typeof o.id !== "string" || !o.id) return { error: "invalid cursor" };
    const score = Number(o.score);
    if (!Number.isFinite(score)) return { error: "invalid cursor score" };
    const rank = o.rank == null ? undefined : Number(o.rank);
    return { score, id: o.id, ...(Number.isFinite(rank) ? { rank } : {}) };
  } catch {
    return { error: "invalid cursor encoding" };
  }
}

export type FeedRankCard = {
  id: string;
  score?: number | null;
  engineScore?: number | null;
  discountVerified?: boolean;
  scoreVersion?: string | null;
  discountPct?: number | null;
  roi?: number | null;
};

function verifiedRank(c: FeedRankCard): number {
  return c.discountVerified && c.scoreVersion === ACTIVE_ENGINE_VERSION ? 1 : 0;
}

/** Orden escaparate: verificados → score motor (sin cap UI) → descuento → ROI → id. */
/** Verificados v2 al frente sin perder el orden relativo dentro de cada grupo. */
export function promoteVerifiedFeedCards<T extends FeedRankCard>(cards: T[]): T[] {
  const verified: T[] = [];
  const rest: T[] = [];
  for (const c of cards) {
    if (c.discountVerified && c.scoreVersion === ACTIVE_ENGINE_VERSION) verified.push(c);
    else rest.push(c);
  }
  return [...verified, ...rest];
}

export function compareFeedRank(a: FeedRankCard, b: FeedRankCard): number {
  const av = verifiedRank(a);
  const bv = verifiedRank(b);
  if (bv !== av) return bv - av;
  const ea = a.engineScore ?? a.score ?? -1;
  const eb = b.engineScore ?? b.score ?? -1;
  if (eb !== ea) return eb - ea;
  const da = a.discountPct ?? -1;
  const db = b.discountPct ?? -1;
  if (db !== da) return db - da;
  const ra = a.roi ?? -1;
  const rb = b.roi ?? -1;
  if (rb !== ra) return rb - ra;
  return b.id.localeCompare(a.id);
}

/** ¿va `row` después de `cursor` en el orden score desc, id desc? */
export function rowAfterFeedCursor(
  row: { score?: number | null; id: string },
  cursor: FeedCursor
): boolean {
  const sa = row.score ?? -1;
  if (sa < cursor.score) return true;
  if (sa > cursor.score) return false;
  return row.id < cursor.id;
}