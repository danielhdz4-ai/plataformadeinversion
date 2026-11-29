/**
 * Memo del feed de oportunidades en el proceso (Node/Edge).
 * El catálogo cambia por scraping cada pocos minutos: recalcular 120 summaries
 * + notaría + mercado oficial en cada navegación es lo que hacía lento el inicio.
 */
const FEED_TTL_MS = 5 * 60_000;
const COUNT_TTL_MS = 60_000;

const feedCache = new Map<string, { at: number; value: unknown }>();
const countCache = new Map<string, { at: number; value: number }>();
const inflight = new Map<string, Promise<unknown>>();

export async function cachedOpportunityFeed<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = feedCache.get(key);
  if (hit && Date.now() - hit.at < FEED_TTL_MS) return hit.value as T;
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  const p = load()
    .then((value) => {
      feedCache.set(key, { at: Date.now(), value });
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export async function cachedOpportunityCount(key: string, load: () => Promise<number>): Promise<number> {
  const hit = countCache.get(key);
  if (hit && Date.now() - hit.at < COUNT_TTL_MS) return hit.value;
  const value = await load();
  countCache.set(key, { at: Date.now(), value });
  return value;
}

/** Precalienta el feed nacional al arrancar la primera request (fire-and-forget). */
export function warmOpportunityFeed(load: () => Promise<unknown>) {
  if (feedCache.size > 0 || inflight.size > 0) return;
  void cachedOpportunityFeed("warm", load).catch(() => {});
}

/**
 * Invalida el feed tras una ingesta: cambiar el catálogo no debe esperar 5 min.
 * Sin argumento limpia todo (feed, contadores y precalentado).
 */
export function invalidateOpportunityCache(prefix?: string) {
  const drop = (k: string) => (prefix ? k.startsWith(prefix) : false);
  for (const k of [...feedCache.keys()]) {
    if (!prefix || drop(k) || k === "warm") feedCache.delete(k);
  }
  for (const k of [...countCache.keys()]) {
    if (!prefix || drop(k)) countCache.delete(k);
  }
}
