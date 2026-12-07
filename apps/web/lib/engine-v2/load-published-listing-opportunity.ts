import { createAdminClient } from "@/lib/supabase/admin";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";

export type PublishedOpportunityColumns = {
  id: string;
  opportunity_score: number | null;
  opportunity_discount_pct: number | null;
  opportunity_valuation_mid: number | null;
  opportunity_computed_at: string | null;
  opportunity_engine_version: string | null;
  opportunity_discount_verified: boolean | null;
  opportunity_needs_review: boolean | null;
  opportunity_data_confidence: string | null;
  is_opportunity: boolean | null;
};

const OPPORTUNITY_SELECT =
  "id, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_computed_at, opportunity_engine_version, opportunity_discount_verified, opportunity_needs_review, opportunity_data_confidence, is_opportunity";

/** Misma fuente que el escaparate en caché (service role / admin). */
export async function loadPublishedOpportunityFieldsByIds(
  ids: string[]
): Promise<Map<string, PublishedOpportunityColumns>> {
  const map = new Map<string, PublishedOpportunityColumns>();
  if (!ids.length) return map;
  const admin = createAdminClient();
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk);
    const { data, error } = await admin.from("listings").select(OPPORTUNITY_SELECT).in("id", slice);
    if (error) throw error;
    for (const row of (data ?? []) as PublishedOpportunityColumns[]) {
      map.set(row.id, row);
    }
  }
  return map;
}

export function mergePublishedOpportunityFields<
  T extends { id: string } & Partial<PublishedOpportunityColumns>,
>(row: T, pub: PublishedOpportunityColumns | undefined): T {
  if (!pub) return row;
  return {
    ...row,
    opportunity_score: pub.opportunity_score ?? row.opportunity_score,
    opportunity_discount_pct: pub.opportunity_discount_pct ?? row.opportunity_discount_pct,
    opportunity_valuation_mid: pub.opportunity_valuation_mid ?? row.opportunity_valuation_mid,
    opportunity_computed_at: pub.opportunity_computed_at ?? row.opportunity_computed_at,
    opportunity_engine_version:
      pub.opportunity_engine_version ?? row.opportunity_engine_version,
    opportunity_discount_verified:
      pub.opportunity_discount_verified ?? row.opportunity_discount_verified,
    opportunity_needs_review: pub.opportunity_needs_review ?? row.opportunity_needs_review,
    opportunity_data_confidence: pub.opportunity_data_confidence ?? row.opportunity_data_confidence,
    is_opportunity: pub.is_opportunity ?? row.is_opportunity,
  };
}

export function isPublishedEngineVersion(version: string | null | undefined): boolean {
  const v = String(version ?? "").trim();
  if (!v) return false;
  if (v === ACTIVE_ENGINE_VERSION) return true;
  return v.startsWith("v2-shadow") && v.includes("0.4");
}