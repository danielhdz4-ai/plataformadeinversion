import { createAdminClient } from "@/lib/supabase/admin";

let cache: { ready: boolean; checkedAt: number } | null = null;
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

/** Filtra por `is_listable` cuando la migración está aplicada (sin relajar aunque el backfill esté en curso). */
export async function shouldFilterFeedByListable(): Promise<boolean> {
  return isListableColumnReady();
}

/** Mismo chequeo sin esperar: 1 fila si está en caché, si no true (columna ya aplicada en prod). */
export function listableColumnReadyFast(): boolean {
  if (cache && Date.now() - cache.checkedAt < CACHE_MS) return cache.ready;
  return true;
}

/** Invalida caché (tests). */
export function resetListableColumnReadyCache(): void {
  cache = null;
}