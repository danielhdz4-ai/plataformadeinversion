import type { SupabaseClient } from "@supabase/supabase-js";

export const POLYGON_ID_PAGE_SIZE = 500;

/** Junta páginas hasta agotar (evita depender del max-rows de PostgREST en una sola RPC). */
export async function fetchAllPolygonListingIds(
  admin: SupabaseClient,
  geojson: string,
  pageSize = POLYGON_ID_PAGE_SIZE
): Promise<string[]> {
  // Sin COUNT previo: en ciudades grandes `listings_in_polygon_count` materializa
  // todo el polígono y dispara statement timeout (regresión escáner dic-2025).
  const ids: string[] = [];
  let offset = 0;
  const maxPages = 40;
  for (let page = 0; page < maxPages; page++) {
    const { data, error } = await admin.rpc("listings_in_polygon_page", {
      geojson,
      page_limit: pageSize,
      page_offset: offset,
    });
    if (error) throw new Error(error.message);
    const slice = ((data ?? []) as { id: string }[]).map((r) => r.id);
    if (!slice.length) break;
    ids.push(...slice);
    if (slice.length < pageSize) break;
    offset += pageSize;
  }
  return ids;
}

/** Utilidad testeable: simula paginación sin Supabase. */
export function mergePagedIdSlices(pages: string[][], expectedTotal?: number): string[] {
  const out = pages.flat();
  if (expectedTotal != null && out.length !== expectedTotal) {
    throw new Error(`mergePagedIdSlices: expected ${expectedTotal}, got ${out.length}`);
  }
  return out;
}