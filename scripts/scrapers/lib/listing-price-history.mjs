import { getSupabase } from "./env.mjs";

/**
 * Historial de precios: guarda un punto cuando el precio cambia (o es el primero).
 * Idempotente (único por anuncio + día) y tolerante a que la tabla aún no exista.
 */

/** Día UTC de un instante: coincide con la columna generada `recorded_day`. */
export function priceHistoryDay(at) {
  return at.toISOString().slice(0, 10);
}

/** Punto más reciente de un anuncio (detecta tabla ausente sin romper). */
async function lastPoint(supabase, listingId) {
  const { data, error } = await supabase
    .from("listing_price_history")
    .select("price, recorded_at")
    .eq("listing_id", listingId)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { error };
  return { point: data ?? null };
}

export async function recordListingPrice(listingId, price, at = new Date()) {
  const p = Number(price);
  if (!listingId || !Number.isFinite(p) || p <= 0) return false;
  const supabase = getSupabase();
  const { error, point: last } = await lastPoint(supabase, listingId);
  if (error) return false; // tabla no creada todavía
  if (last && Number(last.price) === p) return false;

  const { error: insErr } = await supabase
    .from("listing_price_history")
    .upsert({ listing_id: listingId, price: p, recorded_at: at.toISOString() }, {
      onConflict: "listing_id,recorded_day",
      ignoreDuplicates: true,
    });
  return !insErr;
}

/**
 * Registra varios precios de golpe consultando el último de cada anuncio.
 * @param {{ id: string, price: number }[]} rows
 * @param {Date} at
 * @param {{ force?: boolean }} [opts] force = deja el punto aunque el precio no cambie (siembra inicial).
 */
export async function recordListingPrices(rows, at = new Date(), opts = {}) {
  const valid = rows
    .map((r) => ({ id: r.id, price: Number(r.price) }))
    .filter((r) => r.id && Number.isFinite(r.price) && r.price > 0);
  if (!valid.length) return 0;
  const supabase = getSupabase();

  // La tabla puede no existir todavía: probamos con una fila antes de ir en lote.
  const probe = await lastPoint(supabase, valid[0].id);
  if (probe.error) return 0;

  const lastBy = new Map();
  if (probe.point) lastBy.set(valid[0].id, Number(probe.point.price));
  const rest = valid.slice(1).map((r) => r.id);
  for (let i = 0; i < rest.length; i += 200) {
    const chunk = rest.slice(i, i + 200);
    const { data: lastRows, error } = await supabase
      .from("listing_price_history")
      .select("listing_id, price, recorded_at")
      .in("listing_id", chunk)
      .order("recorded_at", { ascending: false });
    if (error) return 0;
    for (const row of lastRows ?? []) {
      if (!lastBy.has(row.listing_id)) lastBy.set(row.listing_id, Number(row.price));
    }
  }

  const inserts = valid
    .filter((r) => opts.force || lastBy.get(r.id) !== r.price)
    .map((r) => ({ listing_id: r.id, price: r.price, recorded_at: at.toISOString() }));
  if (!inserts.length) return 0;

  let written = 0;
  for (let i = 0; i < inserts.length; i += 500) {
    const batch = inserts.slice(i, i + 500);
    const { error: insErr } = await supabase.from("listing_price_history").upsert(batch, {
      onConflict: "listing_id,recorded_day",
      ignoreDuplicates: true,
    });
    if (insErr) {
      console.warn("[price-history] upsert", insErr.message);
      break;
    }
    written += batch.length;
  }
  return written;
}
