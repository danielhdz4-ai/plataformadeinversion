import { provinceCodeFromPostal } from "@/lib/spain/province-from-postal";
import type { SerpaviMunicipalRent } from "@/lib/listing/summary-types";
import type { SupabaseClient } from "@supabase/supabase-js";

const SOURCE = "mivau-serpavi-vdp001";
const TTL_MS = 6 * 3600_000;

type MunRow = {
  geo_code: string;
  geo_name: string | null;
  period: string;
  metrics: Record<string, unknown>;
};

const cacheByProvince = new Map<string, { rows: MunRow[]; at: number }>();

function fresh(at: number) {
  return Date.now() - at < TTL_MS;
}

/** Normaliza nombres municipales para emparejar city del anuncio con SERPAVI. */
export function normalizeMunicipalityLabel(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[''`´]/g, "")
    .replace(/\b(l|el|la|los|las|de|del|d)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function scoreNameMatch(cityNorm: string, officialNorm: string): number {
  if (!cityNorm || !officialNorm) return 0;
  if (cityNorm === officialNorm) return 100;
  if (officialNorm.includes(cityNorm) || cityNorm.includes(officialNorm)) return 85;
  const cityTokens = cityNorm.split(/\s+/).filter(Boolean);
  const offTokens = new Set(officialNorm.split(/\s+/).filter(Boolean));
  let shared = 0;
  for (const t of cityTokens) {
    if (offTokens.has(t)) shared++;
  }
  if (shared === 0) return 0;
  return 40 + (shared / Math.max(cityTokens.length, offTokens.size)) * 40;
}

function rowToSerpavi(row: MunRow): SerpaviMunicipalRent {
  const m = row.metrics;
  return {
    municipalityIneCode: row.geo_code,
    municipalityName: row.geo_name ?? row.geo_code,
    period: row.period,
    rentMonthlyMedianEur: Number(m.rent_monthly_median_eur),
    rentM2Month: Number(m.rent_m2_month),
    rentM2P25: m.rent_m2_p25 != null ? Number(m.rent_m2_p25) : null,
    rentM2P75: m.rent_m2_p75 != null ? Number(m.rent_m2_p75) : null,
    surfaceMedianM2: Number(m.surface_median_m2),
    contractsMedian: m.contracts_median != null ? Number(m.contracts_median) : null,
  };
}

export function matchSerpaviRow(city: string | null | undefined, rows: MunRow[]): SerpaviMunicipalRent | null {
  if (!city?.trim() || rows.length === 0) return null;
  const cityNorm = normalizeMunicipalityLabel(city);
  let best: { row: MunRow; score: number } | null = null;
  for (const row of rows) {
    const name = row.geo_name ?? "";
    const score = scoreNameMatch(cityNorm, normalizeMunicipalityLabel(name));
    if (score > 0 && (!best || score > best.score)) best = { row, score };
  }
  if (!best || best.score < 50) return null;
  return rowToSerpavi(best.row);
}

async function loadSerpaviByProvince(supabase: SupabaseClient, provinceCode: string): Promise<MunRow[]> {
  const hit = cacheByProvince.get(provinceCode);
  if (hit && fresh(hit.at)) return hit.rows;

  const { data, error } = await supabase
    .from("official_market_stats")
    .select("geo_code, geo_name, period, metrics")
    .eq("source", SOURCE)
    .eq("geo_level", "municipality")
    .like("geo_code", `${provinceCode}%`)
    .order("period", { ascending: false })
    .limit(2500);

  if (error) return [];
  const rows = (data ?? []) as MunRow[];
  cacheByProvince.set(provinceCode, { rows, at: Date.now() });
  return rows;
}

export async function fetchSerpaviForListings(
  supabase: SupabaseClient,
  inputs: { id: string; city: string | null; postal_code: string | null }[]
): Promise<Map<string, SerpaviMunicipalRent>> {
  const out = new Map<string, SerpaviMunicipalRent>();
  const byProvince = new Map<string, typeof inputs>();
  for (const row of inputs) {
    const prov = provinceCodeFromPostal(row.postal_code);
    if (!prov || !row.city?.trim()) continue;
    const list = byProvince.get(prov) ?? [];
    list.push(row);
    byProvince.set(prov, list);
  }

  await Promise.all(
    [...byProvince.entries()].map(async ([prov, rows]) => {
      const munRows = await loadSerpaviByProvince(supabase, prov);
      for (const r of rows) {
        const hit = matchSerpaviRow(r.city, munRows);
        if (hit) out.set(r.id, hit);
      }
    })
  );

  return out;
}

/** Caché global de municipios SERPAVI para emparejar solo por nombre de ciudad
 *  (mapa/scan no trae CP en la RPC de bbox). TTL 6 h. */
let allMunicipiosCache: { rows: MunRow[]; at: number } | null = null;

async function loadAllSerpaviMunicipios(supabase: SupabaseClient): Promise<MunRow[]> {
  if (allMunicipiosCache && fresh(allMunicipiosCache.at)) return allMunicipiosCache.rows;
  const { data, error } = await supabase
    .from("official_market_stats")
    .select("geo_code, geo_name, period, metrics")
    .eq("source", SOURCE)
    .eq("geo_level", "municipality")
    .order("period", { ascending: false })
    .limit(4000);
  if (error) return [];
  const rows = (data ?? []) as MunRow[];
  allMunicipiosCache = { rows, at: Date.now() };
  return rows;
}

/** SERPAVI por ciudad para el mapa (sin CP): empareja por nombre contra todos los municipios. */
export async function fetchSerpaviByCity(
  supabase: SupabaseClient,
  cities: (string | null | undefined)[]
): Promise<Map<string, SerpaviMunicipalRent>> {
  const out = new Map<string, SerpaviMunicipalRent>();
  const unique = [...new Set(cities.map((c) => (c ?? "").trim()).filter(Boolean))];
  if (!unique.length) return out;
  const rows = await loadAllSerpaviMunicipios(supabase);
  if (!rows.length) return out;
  for (const city of unique) {
    const hit = matchSerpaviRow(city, rows);
    if (hit) out.set(city, hit);
  }
  return out;
}