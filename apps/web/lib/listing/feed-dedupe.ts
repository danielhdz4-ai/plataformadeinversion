import { normalizeMunicipalityLabel } from "@/lib/listing/serpavi-query";

export type FeedDedupeCard = {
  id: string;
  city?: string | null;
  price: number;
  sqm?: number | null;
  title?: string | null;
  thumbnailUrl?: string | null;
  sourcePortal?: string | null;
};

function normalizeAddress(title: string | null | undefined): string {
  return String(title ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 80);
}

function dedupeKey(card: FeedDedupeCard): string {
  const city = normalizeMunicipalityLabel(card.city ?? "");
  const addr = normalizeAddress(card.title);
  const sqm = card.sqm != null ? Math.round(card.sqm) : 0;
  const pb = Math.round(card.price / 1000);
  const img =
    card.thumbnailUrl?.split("/").pop()?.slice(0, 32) ?? "";
  return `${city}|${pb}|${sqm}|${addr}|${img}`;
}

/** Duplicados: misma ciudad + precio + m² (mismo anuncio republicado). */
export function dedupeByCityPriceSqm<T extends FeedDedupeCard>(cards: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const c of cards) {
    const city = normalizeMunicipalityLabel(c.city ?? "");
    const sqm = c.sqm != null ? Math.round(c.sqm) : 0;
    const key = `${city}|${Math.round(c.price)}|${sqm}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

/** Quita duplicados ciudad+precio±1 %+m²+dirección+foto. */
export function dedupeFeedCards<T extends FeedDedupeCard>(cards: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const c of cards) {
    const key = dedupeKey(c);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

const CITY_CAP_DEFAULT = 12;
const PORTAL_CAP_DEFAULT = 28;
/** Máximo ~40 % del lote por portal (Prompt 22 — diversidad portadas). */
export const PORTAL_CAP_FRACTION = 0.28;
/** Kelify domina ingestion; tope explícito en primera página. */
export const KELIFY_CAP_FRACTION = 0.22;

/** Tope por ciudad y portal en escaparate nacional. */
export function capFeedByCityAndPortal<T extends FeedDedupeCard>(
  cards: T[],
  limit: number,
  opts?: { maxPerCity?: number; maxPerPortal?: number; maxPortalFraction?: number }
): T[] {
  const maxCity = opts?.maxPerCity ?? CITY_CAP_DEFAULT;
  const frac = opts?.maxPortalFraction ?? PORTAL_CAP_FRACTION;
  const maxPortal =
    opts?.maxPerPortal ?? Math.max(8, Math.floor(limit * frac));
  const cityCount = new Map<string, number>();
  const portalCount = new Map<string, number>();
  const out: T[] = [];
  for (const c of cards) {
    const city = normalizeMunicipalityLabel(c.city ?? "unknown");
    const portal = String(c.sourcePortal ?? "unknown").toLowerCase();
    if ((cityCount.get(city) ?? 0) >= maxCity) continue;
    const kelifyCap = Math.max(6, Math.floor(limit * KELIFY_CAP_FRACTION));
    if (portal === "kelify" && (portalCount.get(portal) ?? 0) >= kelifyCap) continue;
    if ((portalCount.get(portal) ?? 0) >= maxPortal) continue;
    out.push(c);
    cityCount.set(city, (cityCount.get(city) ?? 0) + 1);
    portalCount.set(portal, (portalCount.get(portal) ?? 0) + 1);
    if (out.length >= limit) break;
  }
  return out;
}