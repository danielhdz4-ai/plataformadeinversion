/**
 * Alquileres comparables por CP + mediana CP (F3).
 */
export async function attachRentContext(supabase, listings) {
  const cps = [...new Set(listings.map((l) => l.postalCode).filter((cp) => cp && /^[0-9]{5}$/.test(cp)))];
  const rentByCp = new Map();
  const statsByCp = new Map();

  for (const cp of cps) {
    const { data, error } = await supabase
      .from("listings")
      .select("id, price, sqm, property_kind")
      .eq("postal_code", cp)
      .eq("status", "active")
      .eq("operation", "rent")
      .not("sqm", "is", null)
      .gt("sqm", 0)
      .gte("price", 150)
      .limit(200);
    if (!error) {
      rentByCp.set(
        cp,
        (data ?? []).map((r) => ({
          price: Number(r.price),
          sqm: Number(r.sqm),
        }))
      );
    }
  }

  if (cps.length) {
    const { data: stats } = await supabase
      .from("rent_stats_by_postal")
      .select("postal_code, rent_per_m2_month, listings_count")
      .in("postal_code", cps);
    for (const s of stats ?? []) {
      if (s.listings_count >= 5) {
        statsByCp.set(s.postal_code, Number(s.rent_per_m2_month));
      }
    }
  }

  return listings.map((l) => ({
    ...l,
    rentComps: rentByCp.get(l.postalCode) ?? [],
    cpRentM2: statsByCp.get(l.postalCode) ?? null,
    serpaviRentM2: null,
  }));
}