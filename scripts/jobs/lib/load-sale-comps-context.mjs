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

  return listings.map((l) => ({
    ...l,
    saleComps: byCp.get(l.postalCode) ?? [],
  }));
}