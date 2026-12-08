export function encodeOffsetCursor(offset: number): string {
  return Buffer.from(JSON.stringify({ o: offset }), "utf8").toString("base64url");
}

export function decodeOffsetCursor(
  raw: string | null
): number | { error: string } {
  if (!raw) return { error: "cursor required" };
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const o = JSON.parse(json) as { o?: number };
    const n = Number(o.o);
    if (!Number.isFinite(n) || Math.floor(n) !== n || n < 0) {
      return { error: "invalid cursor offset" };
    }
    return n;
  } catch {
    return { error: "invalid cursor encoding" };
  }
}