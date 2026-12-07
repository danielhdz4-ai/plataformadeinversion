import { countListableTrue } from "@/lib/listing/backfill-listable.server";
import { createAdminClient } from "@/lib/supabase/admin";

let cache: { ready: boolean; checkedAt: number } | null = null;
let listableCountCache: { count: number; checkedAt: number } | null = null;
const CACHE_MS = 60_000;

/** PostgREST / Postgres cuando la migración aún no está aplicada. */
export function isMissingListableColumnError(message: string | undefined | null): boolean {
  const msg = (message ?? "").toLowerCase();
  return (
    msg.includes("is_listable") ||
    (msg.includes("column") && msg.includes("listings")) ||
    msg.includes("42703")
  );
}

/**
 * Detecta si `listings.is_listable` existe (migración 20251207193000).
 * Cacheado 60 s para no martillar Supabase en cada tarjeta del feed.
 */
export async function isListableColumnReady(): Promise<boolean> {
  const now = Date.now();
  if (cache && now - cache.checkedAt < CACHE_MS) return cache.ready;

  try {
    const admin = createAdminClient();
    const { error } = await admin.from("listings").select("is_listable").limit(1);
    if (error) {
      const ready = !isMissingListableColumnError(error.message);
      cache = { ready, checkedAt: now };
      return ready;
    }
    cache = { ready: true, checkedAt: now };
    return true;
  } catch {
    cache = { ready: false, checkedAt: now };
    return false;
  }
}

/** Solo filtra por listable cuando la columna existe (evita 500 en prod pre-migración). */
export function withListableFilter<Q extends { eq: (column: string, value: boolean) => Q }>(
  query: Q,
  applyFilter: boolean
): Q {
  return applyFilter ? query.eq("is_listable", true) : query;
}

/**
 * Filtra por `is_listable` solo si la columna existe y hay al menos un listable
 * (evita escaparate vacío tras migración antes del backfill).
 */
export async function shouldFilterFeedByListable(): Promise<boolean> {
  const ready = await isListableColumnReady();
  if (!ready) return false;
  const now = Date.now();
  if (listableCountCache && now - listableCountCache.checkedAt < CACHE_MS) {
    return listableCountCache.count > 0;
  }
  try {
    const admin = createAdminClient();
    const count = (await countListableTrue(admin)) ?? 0;
    listableCountCache = { count, checkedAt: now };
    return count > 0;
  } catch {
    return false;
  }
}

/** Invalida caché (tests). */
export function resetListableColumnReadyCache(): void {
  cache = null;
  listableCountCache = null;
}