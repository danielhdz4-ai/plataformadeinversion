import type { SupabaseClient } from "@supabase/supabase-js";

export async function loadCpCentroidsByPostalCode(
  admin: SupabaseClient,
  postalCodes: string[]
): Promise<Map<string, { lat: number; lng: number }>> {
  const uniq = [
    ...new Set(
      postalCodes
        .map((c) => c?.replace(/\D/g, "").slice(0, 5))
        .filter((c): c is string => c.length === 5)
    ),
  ];
  const out = new Map<string, { lat: number; lng: number }>();
  if (!uniq.length) return out;

  const CHUNK = 200;
  for (let i = 0; i < uniq.length; i += CHUNK) {
    const batch = uniq.slice(i, i + CHUNK);
    const { data, error } = await admin
      .from("cp_centroids")
      .select("postal_code, lat, lng")
      .in("postal_code", batch);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const pc = String(row.postal_code);
      out.set(pc, { lat: Number(row.lat), lng: Number(row.lng) });
    }
  }
  return out;
}