import { provinceCodeFromPostal } from "@/lib/spain/province-from-postal";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function fetchOfficialMarketForPostals(
  supabase: SupabaseClient,
  postals: (string | null | undefined)[]
): Promise<Map<string, { source: string; period: string; metrics: Record<string, unknown> }[]>> {
  const byProvince = new Map<string, string[]>();
  for (const pc of postals) {
    if (!pc) continue;
    const prov = provinceCodeFromPostal(pc);
    if (!prov) continue;
    const list = byProvince.get(prov) ?? [];
    list.push(pc);
    byProvince.set(prov, list);
  }

  const officialByProvince = new Map<
    string,
    { source: string; period: string; metrics: Record<string, unknown> }[]
  >();

  const { data: nationalIrav } = await supabase
    .from("official_market_stats")
    .select("source, period, metrics")
    .eq("geo_level", "national")
    .eq("source", "ine-irav-72975")
    .order("scraped_at", { ascending: false })
    .limit(1);

  const iravNationalRow = nationalIrav?.[0]
    ? {
        source: nationalIrav[0].source as string,
        period: nationalIrav[0].period as string,
        metrics: (nationalIrav[0].metrics as Record<string, unknown>) ?? {},
      }
    : null;

  await Promise.all(
    [...byProvince.keys()].map(async (prov) => {
      const { data } = await supabase
        .from("official_market_stats")
        .select("source, period, metrics")
        .eq("geo_level", "province")
        .eq("geo_code", prov)
        .order("scraped_at", { ascending: false })
        .limit(12);
      const mapped = (data ?? []).map((o) => ({
        source: o.source as string,
        period: o.period as string,
        metrics: (o.metrics as Record<string, unknown>) ?? {},
      }));
      const bySource = new Map<string, (typeof mapped)[0]>();
      for (const row of mapped) {
        if (!bySource.has(row.source)) bySource.set(row.source, row);
      }
      if (iravNationalRow && !bySource.has("ine-irav-72975")) {
        bySource.set("ine-irav-72975", iravNationalRow);
      }
      officialByProvince.set(prov, [...bySource.values()]);
    })
  );

  const byPostal = new Map<
    string,
    { source: string; period: string; metrics: Record<string, unknown> }[]
  >();
  for (const [prov, pcs] of byProvince) {
    const stats = officialByProvince.get(prov) ?? [];
    for (const pc of pcs) byPostal.set(pc, stats);
  }
  return byPostal;
}

export async function fetchOfficialMarketForPostal(
  supabase: SupabaseClient,
  postal: string | null | undefined
) {
  const map = await fetchOfficialMarketForPostals(supabase, postal ? [postal] : []);
  if (!postal) return [];
  return map.get(postal) ?? [];
}
