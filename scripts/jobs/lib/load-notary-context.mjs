/** Notariado por CP para analyzeListing (operationsCount, es_estimado). */
export async function attachNotaryContext(supabase, listings) {
  const cps = [...new Set(listings.map((l) => l.postalCode).filter((cp) => cp && /^[0-9]{5}$/.test(cp)))];
  if (!cps.length) return listings.map((l) => ({ ...l, notary: null }));

  const { data, error } = await supabase
    .from("notary_stats")
    .select("postal_code, price_m2, avg_price, avg_surface, operations_count, es_estimado")
    .in("postal_code", cps);
  if (error) throw error;

  const byCp = new Map();
  for (const row of data ?? []) {
    byCp.set(row.postal_code, {
      priceM2: row.price_m2 != null ? Number(row.price_m2) : null,
      avgPrice: row.avg_price != null ? Number(row.avg_price) : null,
      avgSurface: row.avg_surface != null ? Number(row.avg_surface) : null,
      operationsCount: row.operations_count != null ? Number(row.operations_count) : null,
      esEstimado: Boolean(row.es_estimado),
    });
  }

  return listings.map((l) => ({
    ...l,
    notary: byCp.get(l.postalCode) ?? null,
  }));
}