/**
 * Mapa postal_code → mediana €/m²/mes (RPC `rent_price_by_postal`).
 * Usado en precompute ROI cuando faltan comparables espaciales.
 */
export async function loadRentPerM2ByPostal(supabase) {
  const { data, error } = await supabase.rpc("rent_price_by_postal");
  if (error) {
    console.warn("rent_price_by_postal", error.message);
    return new Map();
  }
  const map = new Map();
  for (const row of data ?? []) {
    const pc = String(row.postal_code ?? "");
    const m2 = Number(row.rent_per_m2_month);
    if (pc.length === 5 && Number.isFinite(m2) && m2 > 1.5 && m2 < 60) {
      map.set(pc, { perM2: m2, listingsCount: Number(row.listings_count) || 0 });
    }
  }
  return map;
}

/**
 * Renta mensual estimada desde inventario de alquiler del CP (conservador ×0.92).
 */
export function rentEstFromCpRef(sale, rentCpMap, capRentEstForSalePrice) {
  const pc = String(sale.postal_code ?? "");
  const hit = rentCpMap.get(pc);
  const sqm = Number(sale.sqm);
  if (!hit || !Number.isFinite(sqm) || sqm < 12) return null;
  let rentEst = Math.round(sqm * hit.perM2 * 0.92);
  rentEst = capRentEstForSalePrice(rentEst, Number(sale.price));
  if (rentEst == null) return null;
  const confidence = hit.listingsCount >= 8 ? "medium" : "low";
  return { rentEst, confidence, comparablesCount: hit.listingsCount, source: "cp_rent" };
}