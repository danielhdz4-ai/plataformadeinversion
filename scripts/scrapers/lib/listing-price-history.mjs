import { getSupabase } from "./env.mjs";

/**
 * Historial de precios: guarda un punto cuando el precio cambia (o es el primero).
 * Idempotente y tolerante a que la tabla aún no exista (SQL pendiente).
 */
export async function recordListingPrice(listingId, price, at = new Date()) {
  const p = Number(price);
  if (!listingId || !Number.isFinite(p) || p <= 0) return false;
  const supabase = getSupabase();
  const { data: last, error } = await supabase
    .from("listing_price_history")
    .select("price")
    .eq("listing_id", listingId)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return false; // tabla no creada todavía
  if (last && Number(last.price) === p) return false;
  const { error: insErr } = await supabase
    .from("listing_price_history")
    .insert({ listing_id: listingId, price: p, recorded_at: at.toISOString() });
  return !insErr;
}

/** Registra varios precios de golpe consultando el último de cada anuncio. */
export async function recordListingPrices(rows, at = new Date()) {
  const valid = rows
    .map((r) => ({ id: r.id, price: Number(r.price) }))
    .filter((r) => r.id && Number.isFinite(r.price) && r.price > 0);
  if (!valid.length) return 0;
  const supabase = getSupabase();
  const { data: lastRows, error } = await supabase
    .from("listing_price_history")
    .select("listing_id, price")
    .in(
      "listing_id",
      valid.map((r) => r.id)
    )
    .order("recorded_at", { ascending: false });
  if (error) return 0;
  const lastBy = new Map();
  for (const row of lastRows ?? []) {
    if (!lastBy.has(row.listing_id)) lastBy.set(row.listing_id, Number(row.price));
  }
  const inserts = valid
    .filter((r) => lastBy.get(r.id) !== r.price)
    .map((r) => ({ listing_id: r.id, price: r.price, recorded_at: at.toISOString() }));
  if (!inserts.length) return 0;
  const { error: insErr } = await supabase
    .from("listing_price_history")
    .upsert(inserts, { onConflict: "listing_id,recorded_day", ignoreDuplicates: true });
  return insErr ? 0 : inserts.length;
}
