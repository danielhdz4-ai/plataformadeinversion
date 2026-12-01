import { notaryRowForListingValuation } from "@/lib/listing/notary-valuation-scope";
import { provinceCodeFromPostal } from "@/lib/spain/province-from-postal";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Datos de zona cacheados en memoria del proceso (Edge/Node).
 * Cambian como mucho una vez al día: no tiene sentido pedirlos en cada request.
 */
const ITP_TTL_MS = 6 * 3600_000;
const NOTARY_TTL_MS = 30 * 60_000;
const OFFICIAL_TTL_MS = 6 * 3600_000;

type OfficialRow = { source: string; period: string; metrics: Record<string, unknown> };

const itpCache = new Map<string, { pct: number; at: number }>();
const notaryCache = new Map<string, { row: Record<string, unknown> | null; at: number }>();
const officialCache = new Map<string, { rows: OfficialRow[]; at: number }>();
/** Mediana €/m² de anuncios por CP: cambia lento, se cachea 30 min. */
const m2MedianCache = new Map<string, { median: number | null; at: number }>();
const LISTING_M2_TTL_MS = 30 * 60_000;
/** €/m²/mes real de alquiler por CP (inventario propio). */
const rentM2Cache = new Map<string, { value: number | null; at: number }>();
const RENT_M2_TTL_MS = 30 * 60_000;

/**
 * €/m²/mes de alquiler del CP según el inventario de alquiler real.
 * Usa la RPC `rent_reference_for_cp` (migración 20251128160000). Si la RPC aún no
 * está desplegada devuelve null sin romper la página; el fallback provincial entra
 * después en `computeSanityRent`.
 */
export async function loadRentM2ByPostal(
  supabase: SupabaseClient,
  postalCode: string | null | undefined,
  sqm: number | null | undefined
): Promise<number | null> {
  if (!postalCode || sqm == null) return null;
  const hit = rentM2Cache.get(postalCode);
  if (fresh(hit, RENT_M2_TTL_MS)) return hit!.value;

  const { data, error } = await supabase.rpc("rent_reference_for_cp", {
    p_postal_code: postalCode,
    p_sqm: sqm,
  });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  const perM2 = row?.rent_per_m2_month != null ? Number(row.rent_per_m2_month) : null;
  rentM2Cache.set(postalCode, { value: perM2, at: Date.now() });
  return perM2;
}

function fresh<T extends { at: number }>(hit: T | undefined, ttl: number): hit is T {
  return Boolean(hit && Date.now() - hit.at < ttl);
}

export async function loadItpByCcaa(
  supabase: SupabaseClient,
  ccaas: (string | null | undefined)[]
): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const missing: string[] = [];
  for (const raw of ccaas) {
    const key = raw?.trim();
    if (!key || out.has(key) || missing.includes(key)) continue;
    const hit = itpCache.get(key);
    if (fresh(hit, ITP_TTL_MS)) out.set(key, hit.pct);
    else missing.push(key);
  }
  if (missing.length > 0) {
    const { data } = await supabase.from("tax_rules").select("ccaa, itp_pct").in("ccaa", missing);
    const seen = new Set<string>();
    for (const r of data ?? []) {
      const key = r.ccaa as string;
      const pct = r.itp_pct != null ? Number(r.itp_pct) : 10;
      out.set(key, pct);
      itpCache.set(key, { pct, at: Date.now() });
      seen.add(key);
    }
    for (const key of missing) {
      if (!seen.has(key)) {
        out.set(key, 10);
        itpCache.set(key, { pct: 10, at: Date.now() });
      }
    }
  }
  return out;
}

export async function loadNotaryByPostal(
  supabase: SupabaseClient,
  postals: string[]
): Promise<Map<string, Record<string, unknown>>> {
  const out = new Map<string, Record<string, unknown>>();
  const missing: string[] = [];
  for (const pc of postals) {
    const hit = notaryCache.get(pc);
    if (fresh(hit, NOTARY_TTL_MS)) {
      if (hit.row) out.set(pc, hit.row);
    } else {
      missing.push(pc);
    }
  }
  if (missing.length > 0) {
    const { data } = await supabase.from("notary_stats").select("*").in("postal_code", missing);
    const found = new Set<string>();
    for (const n of data ?? []) {
      const pc = n.postal_code as string;
      found.add(pc);
      if (!out.has(pc)) out.set(pc, n);
      notaryCache.set(pc, { row: n, at: Date.now() });
    }
    for (const pc of missing) {
      if (!found.has(pc)) notaryCache.set(pc, { row: null, at: Date.now() });
    }
  }
  return out;
}

/**
 * Mediana de €/m² de los anuncios activos de cada CP.
 * Es la referencia más honesta para valorar: la media la mueven anuncios raros
 * (garajes-etiqueta, superficies mal medidas) y el notariado es de ámbito municipal.
 */
export async function loadListingM2MedianByPostal(
  supabase: SupabaseClient,
  postals: string[]
): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const missing: string[] = [];
  for (const pc of postals) {
    const hit = m2MedianCache.get(pc);
    if (fresh(hit, LISTING_M2_TTL_MS)) {
      if (hit.median != null) out.set(pc, hit.median);
    } else if (!missing.includes(pc)) {
      missing.push(pc);
    }
  }
  if (missing.length === 0) return out;

  const results = await Promise.all(
    missing.map(async (pc) => {
      const { data } = await supabase
        .from("listings")
        .select("price, sqm")
        .eq("postal_code", pc)
        .eq("status", "active")
        .eq("operation", "sale")
        .not("sqm", "is", null)
        .gt("sqm", 25)
        .lt("sqm", 600)
        .limit(800);
      const m2 = (data ?? [])
        .map((r) => Number(r.price) / Number(r.sqm))
        .filter((v) => Number.isFinite(v) && v > 300 && v < 25_000)
        .sort((a, b) => a - b);
      if (m2.length < 8) return { pc, median: null, n: m2.length };
      return { pc, median: m2[Math.floor(m2.length / 2)]!, n: m2.length };
    })
  );

  for (const r of results) {
    m2MedianCache.set(r.pc, { median: r.median, at: Date.now() });
    if (r.median != null) out.set(r.pc, r.median);
  }
  return out;
}

export async function loadOfficialMarketByPostal(
  supabase: SupabaseClient,
  postals: (string | null | undefined)[]
): Promise<Map<string, OfficialRow[]>> {
  const byPostal = new Map<string, OfficialRow[]>();
  const provinces = new Map<string, string[]>();
  for (const pc of postals) {
    if (!pc) continue;
    const prov = provinceCodeFromPostal(pc);
    if (!prov) continue;
    const list = provinces.get(prov) ?? [];
    list.push(pc);
    provinces.set(prov, list);
  }

  const byProvince = new Map<string, OfficialRow[]>();
  const missing: string[] = [];
  for (const prov of provinces.keys()) {
    const hit = officialCache.get(prov);
    if (fresh(hit, OFFICIAL_TTL_MS)) byProvince.set(prov, hit.rows);
    else missing.push(prov);
  }

  await Promise.all(
    missing.map(async (prov) => {
      const { data } = await supabase
        .from("official_market_stats")
        .select("source, period, metrics")
        .eq("geo_level", "province")
        .eq("geo_code", prov)
        .order("scraped_at", { ascending: false })
        .limit(12);
      const rows = (data ?? []).map((o) => ({
        source: o.source as string,
        period: o.period as string,
        metrics: (o.metrics as Record<string, unknown>) ?? {},
      }));
      byProvince.set(prov, rows);
      officialCache.set(prov, { rows, at: Date.now() });
    })
  );

  for (const [prov, pcs] of provinces) {
    const rows = byProvince.get(prov) ?? [];
    for (const pc of pcs) byPostal.set(pc, rows);
  }
  return byPostal;
}

export { notaryRowForListingValuation };
