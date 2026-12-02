import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
  const admin = createAdminClient();
  const portalCounts: Record<string, number> = {};
  for (const portal of [
    "kelify",
    "pisos_com",
    "hipoges",
    "solvia",
    "fotocasa",
    "habitaclia",
    "altamira",
    "servihabitat",
  ]) {
    const { count } = await admin
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("operation", "sale")
      .eq("status", "active")
      .eq("source_portal", portal);
    if ((count ?? 0) > 0) portalCounts[portal] = count ?? 0;
  }

  const saleActive = await admin
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "sale")
    .eq("status", "active");
  const rentActive = await admin
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "rent")
    .eq("status", "active");
  const { data: runs } = await admin
    .from("scrape_runs")
    .select("source, status, started_at, finished_at, listings_inserted")
    .order("started_at", { ascending: false })
    .limit(24);
  const lastCompleted =
    (runs ?? []).find((r) => r.status === "completed" || r.status === "failed") ?? null;
  const lastRunning = (runs ?? []).find((r) => r.status === "running") ?? null;
  const { data: coverage } = await admin.from("coverage_regions").select("slug, last_scrape_at, tier");

  const { count: opportunities } = await admin
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "sale")
    .eq("status", "active")
    .eq("is_opportunity", true);

  const { count: withInvestment } = await admin
    .from("listing_investment")
    .select("listing_id, listings!inner(id)", { count: "exact", head: true })
    .eq("listings.operation", "sale")
    .eq("listings.status", "active");

  const saleN = saleActive.count ?? 0;
  const investmentCoveragePct =
    saleN > 0 ? Math.round(((withInvestment ?? 0) / saleN) * 1000) / 10 : null;

  let engineCatalog: Record<string, number> | null = null;
  const { data: catRaw, error: catErr } = await admin.rpc("catalog_stats", { p_cp: null });
  if (!catErr && catRaw && typeof catRaw === "object") {
    engineCatalog = catRaw as Record<string, number>;
  }

  return NextResponse.json({
    listings: {
      saleActive: saleN,
      rentActive: rentActive.count ?? 0,
      saleByPortal: portalCounts,
    },
    quality: {
      opportunities: opportunities ?? 0,
      investmentCoveragePct,
      highConfRoiHint: "ROI visible solo con rent_confidence defendible",
      engineCatalog,
    },
    scrapeRuns: runs ?? [],
    lastScrape: lastCompleted,
    scrapeInProgress: lastRunning,
    coverage: coverage ?? [],
  });
}
