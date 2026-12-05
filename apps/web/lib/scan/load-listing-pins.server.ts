import type { SupabaseClient } from "@supabase/supabase-js";

const PIN_CHUNK = 400;

export async function loadListingPinsByIds(
  admin: SupabaseClient,
  ids: string[]
): Promise<Map<string, { lng: number; lat: number }>> {
  const out = new Map<string, { lng: number; lat: number }>();
  for (let i = 0; i < ids.length; i += PIN_CHUNK) {
    const slice = ids.slice(i, i + PIN_CHUNK);
    const { data } = await admin.rpc("listings_pins_by_ids", { ids: slice });
    for (const p of data ?? []) {
      const lng = p.lng as number;
      const lat = p.lat as number;
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        out.set(p.id as string, { lng, lat });
      }
    }
  }
  return out;
}