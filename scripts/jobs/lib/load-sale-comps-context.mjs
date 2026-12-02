/**
 * Agrupa comps activos por CP para ENGINE v2 (F2).
 */
export async function attachSaleCompPools(supabase, listings) {
  const cps = [...new Set(listings.map((l) => l.postalCode).filter((cp) => cp && /^[0-9]{5}$/.test(cp)))];
  const byCp = new Map();

  for (const cp of cps) {
    const { data, error } = await supabase
      .from("listings")
      .select("id, price, sqm, property_kind")
      .eq("postal_code", cp)
      .eq("status", "active")
      .eq("operation", "sale")
      .not("sqm", "is", null)
      .gt("sqm", 0)
      .gt("price", 0)
      .limit(350);
    if (error) {
      console.warn("saleComps", cp, error.message);
      byCp.set(cp, []);
      continue;
    }
    byCp.set(
      cp,
      (data ?? []).map((r) => ({
        id: r.id,
        price: Number(r.price),
        sqm: Number(r.sqm),
        propertyKind: r.property_kind,
      }))
    );
  }

  const citiesNeeding = listings.filter(
    (l) => l.postalCode && (byCp.get(l.postalCode) ?? []).length < 12 && l.city
  );
  const byCity = new Map();
  for (const city of [...new Set(citiesNeeding.map((l) => l.city))]) {
    const { data } = await supabase
      .from("listings")
      .select("id, price, sqm, property_kind")
      .eq("city", city)
      .eq("status", "active")
      .eq("operation", "sale")
      .not("sqm", "is", null)
      .gt("sqm", 0)
      .limit(500);
    byCity.set(
      city,
      (data ?? []).map((r) => ({
        id: r.id,
        price: Number(r.price),
        sqm: Number(r.sqm),
        propertyKind: r.property_kind,
      }))
    );
  }

  return listings.map((l) => {
    const cpPool = byCp.get(l.postalCode) ?? [];
    const cityPool = l.city ? byCity.get(l.city) ?? [] : [];
    const merged = new Map();
    for (const c of [...cpPool, ...cityPool]) {
      if (c.id) merged.set(c.id, c);
    }
    return {
      ...l,
      saleComps: [...merged.values()],
    };
  });
}