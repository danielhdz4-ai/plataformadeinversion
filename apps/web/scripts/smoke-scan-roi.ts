import { runScanForPolygon } from "../lib/scan/runScan";
import { createAdminClient } from "../lib/supabase/admin";

const POLYGON = {
  type: "Polygon" as const,
  coordinates: [
    [
      [-3.652, 40.378],
      [-3.628, 40.378],
      [-3.628, 40.362],
      [-3.652, 40.362],
      [-3.652, 40.378],
    ],
  ],
};

const FILTERS = { priceMin: 40000, priceMax: 350000, onlyWithRoi: false, minRoiGross: 0 };
const ops = ["buy", "buy_to_rent", "buy_to_rent_rooms"] as const;

async function main() {
  const admin = createAdminClient();
  const { data: anyScan } = await admin.from("scans").select("user_id").limit(1).maybeSingle();
  const userId = anyScan?.user_id;
  if (!userId) {
    console.error("No hay scans previos para obtener user_id");
    process.exit(1);
  }

  for (const operation of ops) {
    const { data: scan, error } = await admin
      .from("scans")
      .insert({ user_id: userId, polygon: POLYGON, filters: FILTERS, operation, status: "pending" })
      .select("id")
      .single();
    if (error || !scan) {
      console.error(operation, "insert failed", error?.message);
      continue;
    }
    const id = scan.id as string;
    try {
      const n = await runScanForPolygon(id, POLYGON, FILTERS, operation);
      const { data: top } = await admin
        .from("scan_results")
        .select("listing_id, rank, roi_gross")
        .eq("scan_id", id)
        .order("rank")
        .limit(3);
      console.log(JSON.stringify({ operation, resultCount: n, top }));
    } catch (e) {
      console.error(operation, e instanceof Error ? e.message : e);
    } finally {
      await admin.from("scan_results").delete().eq("scan_id", id);
      await admin.from("scans").delete().eq("id", id);
    }
  }
}

main();