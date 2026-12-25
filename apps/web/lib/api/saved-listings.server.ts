import { createAdminClient } from "@/lib/supabase/admin";

export type SavedListingRow = {
  id: string;
  title: string | null;
  price: number | null;
  source_url: string | null;
  source_portal: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sqm: number | null;
  city: string | null;
  status: string | null;
  listing_investment?:
    | { rent_est: number | null; rent_confidence: string | null; roi_gross: number | null }
    | { rent_est: number | null; rent_confidence: string | null; roi_gross: number | null }[]
    | null;
};

export type SavedDealItem = {
  id: string;
  listingId: string;
  listing: SavedListingRow | null;
  unavailable: boolean;
};

/**
 * Listados guardados con join vía service role (archived sigue visible como «Ya no disponible»).
 */
export async function loadSavedDealsForUser(userId: string): Promise<SavedDealItem[]> {
  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("saved_deals")
    .select("id, listing_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const deals = rows ?? [];
  if (deals.length === 0) return [];

  const ids = deals.map((d) => d.listing_id as string);
  const { data: listings, error: listErr } = await admin
    .from("listings")
    .select(
      "id, title, price, source_url, source_portal, bedrooms, bathrooms, sqm, city, status, listing_investment(rent_est, rent_confidence, roi_gross)"
    )
    .in("id", ids);
  if (listErr) throw listErr;

  const byId = new Map((listings ?? []).map((l) => [String(l.id), l as SavedListingRow]));

  return deals.map((d) => {
    const listingId = String(d.listing_id);
    const listing = byId.get(listingId) ?? null;
    const unavailable =
      !listing || listing.status === "archived" || listing.status === "deleted" || listing.status === "inactive";
    return {
      id: String(d.id),
      listingId,
      listing,
      unavailable,
    };
  });
}