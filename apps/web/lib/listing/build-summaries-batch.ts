import { buildListingSummary } from "@/lib/listing/build-summary";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { notaryRowForListingValuation } from "@/lib/listing/notary-valuation-scope";
import {
  loadItpByCcaa,
  loadListingM2MedianByPostal,
  loadNotaryByPostal,
  loadOfficialMarketByPostal,
  loadRentM2ByPostal,
} from "@/lib/listing/zone-stats-cache";
import type { ListingSummary } from "@/lib/listing/summary-types";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ListingRowForSummary = {
  id: string;
  price: number;
  sqm: number | null;
  title: string | null;
  bedrooms: number | null;
  postal_code: string | null;
  city: string | null;
  ccaa: string | null;
  source_portal?: string | null;
  source_url?: string | null;
  scraped_at?: string | null;
  listing_investment?: {
    rent_est: number | null;
    roi_gross: number | null;
    rent_confidence: string | null;
    comparables_count: number;
  } | null;
};

export async function buildSummariesBatch(
  supabase: SupabaseClient,
  rows: ListingRowForSummary[]
): Promise<Record<string, ListingSummary>> {
  const postals = [...new Set(rows.map((l) => l.postal_code).filter(Boolean))] as string[];

  // Todo lo de referencia (notaría, mercado oficial, ITP) en paralelo y cacheado en memoria.
  const [notaryRows, officialByPostal, itpByCcaa, medianByPostal] = await Promise.all([
    loadNotaryByPostal(supabase, postals),
    loadOfficialMarketByPostal(supabase, rows.map((l) => l.postal_code)),
    loadItpByCcaa(supabase, rows.map((l) => l.ccaa)),
    loadListingM2MedianByPostal(supabase, postals),
  ]);

  /**
   * €/m²/mes de alquiler del CP: misma RPC para todas las filas del lote (una vez por
   * CP). Si la migración no está aplicada, el fallback provincial actúa en el resumen.
   */
  const rentM2ByPostal = new Map<string, number>();
  await Promise.all(
    postals.map(async (pc) => {
      const v = await loadRentM2ByPostal(supabase, pc, 80);
      if (v != null) rentM2ByPostal.set(pc, v);
    })
  );

  const notaryByPostal = new Map(notaryRows);

  function notaryForListing(postal: string | null | undefined) {
    return notaryRowForListingValuation(postal, notaryByPostal);
  }

  const summaries: Record<string, ListingSummary> = {};

  for (const row of rows) {
    const inv = row.listing_investment;
    const itpPct = (row.ccaa ? itpByCcaa.get(row.ccaa.trim()) : undefined) ?? 10;

    summaries[row.id] = buildListingSummary(
      {
        id: row.id,
        price: Number(row.price),
        sqm: resolveListingSqm(row.sqm, row.title),
        postal_code: row.postal_code,
        ccaa: row.ccaa,
        source_portal: row.source_portal,
        title: row.title,
        source_url: row.source_url,
        scraped_at: row.scraped_at,
        listing_investment: inv
          ? {
              rent_est: inv.rent_est,
              roi_gross: inv.roi_gross,
              rent_confidence: inv.rent_confidence,
              comparables_count: inv.comparables_count ?? 0,
            }
          : null,
      },
      [],
      notaryForListing(row.postal_code),
      row.postal_code ? officialByPostal.get(row.postal_code) ?? [] : [],
      itpPct,
      null,
      row.postal_code ? (medianByPostal.get(row.postal_code) ?? null) : null,
      row.postal_code ? (rentM2ByPostal.get(row.postal_code) ?? null) : null
    );
  }

  return summaries;
}
