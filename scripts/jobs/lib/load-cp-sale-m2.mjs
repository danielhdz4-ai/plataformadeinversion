/**
 * Mediana €/m² venta por CP (ancla F2 cuando faltan comps).
 */
export async function attachCpSaleM2(supabase, listings) {
  const cps = [...new Set(listings.map((l) => l.postalCode).filter((cp) => cp && /^[0-9]{5}$/.test(cp)))];
  const m2ByCp = new Map();
  for (const cp of cps) {
    const { data } = await supabase
      .from("listings")
      .select("price, sqm")
      .eq("postal_code", cp)
      .eq("status", "active")
      .eq("operation", "sale")
      .not("sqm", "is", null)
      .gt("sqm", 0)
      .limit(400);
    const per = (data ?? [])
      .map((r) => Number(r.price) / Number(r.sqm))
      .filter((x) => Number.isFinite(x) && x > 200 && x < 25_000)
      .sort((a, b) => a - b);
    if (per.length >= 8) {
      m2ByCp.set(cp, per[Math.floor(per.length / 2)]);
    }
  }
  return listings.map((l) => ({
    ...l,
    cpSaleM2: m2ByCp.get(l.postalCode) ?? null,
  }));
}