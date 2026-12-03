import type { SupabaseClient } from "@supabase/supabase-js";

export const POLYGON_ID_PAGE_SIZE = 500;

/** Junta páginas hasta agotar (evita depender del max-rows de PostgREST en una sola RPC). */
export async function fetchAllPolygonListingIds(
  admin: SupabaseClient,
  geojson: string,
  pageSize = POLYGON_ID_PAGE_SIZE
): Promise<string[]> {
  const countRes = await admin.rpc("listings_in_polygon_count", { geojson });
  if (countRes.error) throw new Error(countRes.error.message);
  const total = Number(countRes.data ?? 0);
  if (!Number.isFinite(total) || total <= 0) return [];

  const ids: string[] = [];
  for (let offset = 0; offset < total; offset += pageSize) {
    const { data, error } = await admin.rpc("listings_in_polygon_page", {
      geojson,
      page_limit: pageSize,
      page_offset: offset,
    });
    if (error) throw new Error(error.message);
    const page = ((data ?? []) as { id: string }[]).map((r) => r.id);
    if (!page.length) break;
    ids.push(...page);
    if (page.length < pageSize) break;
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