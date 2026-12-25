/**
 * Aceptación BLOQUE 4 (ruta servidor nacional).
 *   pnpm --filter @pi/web exec tsx ../../scripts/ops/verify-block4-feed-filters.ts
 */
import { feedFiltersFromParams } from "@/lib/listing/feed-filters-server";
import { loadFilteredFeedShowcasePage } from "@/lib/opportunities/filtered-feed-showcase.server";

async function run(label: string, query: string) {
  const p = new URLSearchParams(query);
  const filters = feedFiltersFromParams(p);
  const { items, totalQualified } = await loadFilteredFeedShowcasePage({
    limit: 100,
    cursor: null,
    filters,
  });
  const minRoi = Number(p.get("roi") ?? 0);
  let violations = 0;
  for (const it of items) {
    if (minRoi > 0 && (it.roi == null || it.roi < minRoi)) violations++;
    if (p.get("roiOnly") === "1" && (it.roi == null || it.roi <= 0)) violations++;
    const discMin = Number(p.get("disc") ?? 0);
    if (discMin > 0 && (it.discountPct == null || it.discountPct < discMin)) violations++;
    const scMin = Number(p.get("scmin") ?? p.get("score") ?? 0);
    if (scMin > 0 && (it.score == null || it.score < scMin)) violations++;
  }
  console.log(label, { query, totalQualified, page: items.length, violations });
  return violations === 0;
}

async function main() {
  const ok8 = await run("roi_ge_8", "roi=8&roiOnly=1");
  const ok99 = await run("roi_ge_99", "roi=99");
  process.exit(ok8 && ok99 ? 0 : 1);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});