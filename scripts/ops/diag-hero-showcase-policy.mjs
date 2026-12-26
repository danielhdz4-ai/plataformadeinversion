/**
 * Cuenta filas hero tras política de superficie (local).
 * cd apps/web && node --env-file=.env.local ./node_modules/tsx/dist/cli.mjs ../scripts/ops/diag-hero-showcase-policy.mjs
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { FEED_SHOWCASE_SELECT } from "@/lib/opportunities/feed-showcase-row";
import {
  displayDiscountFromShowcaseRow,
  passesShowcaseSurfacePolicy,
} from "@/lib/listing/showcase-surface-policy";

async function main() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .eq("verified", true)
    .limit(800);
  if (error) throw error;
  const policy = (data ?? []).filter((r) => passesShowcaseSurfacePolicy(r, { requireResidential: true }));
  const hero = policy.filter((r) => {
    const p = Number(r.price);
    return p >= 40_000 && p <= 350_000 && (r.sqm ?? 0) >= 45 && r.source_portal !== "demo";
  });
  console.log({
    verified: data?.length ?? 0,
    policy: policy.length,
    heroBand: hero.length,
    sampleDiscount: hero.slice(0, 2).map((r) => displayDiscountFromShowcaseRow(r)),
  });
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});