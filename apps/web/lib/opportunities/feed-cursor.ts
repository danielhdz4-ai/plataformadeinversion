export type FeedCursor = { score: number; id: string };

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
    return { score, id: o.id };
  } catch {
    return { error: "invalid cursor encoding" };
  }
}

/** Orden escaparate: score desc, id desc. */
export function compareFeedRank(
  a: { score?: number | null; id: string },
  b: { score?: number | null; id: string }
): number {
  const sa = a.score ?? -1;
  const sb = b.score ?? -1;
  if (sb !== sa) return sb - sa;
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