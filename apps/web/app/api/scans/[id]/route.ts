import { isOpenAccess } from "@/lib/open-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextResponse } from "next/server";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await getDbClient();
  if (!isOpenAccess()) {
    const auth = await requireAppUser();
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { data: owner } = await supabase.from("scans").select("user_id").eq("id", id).single();
    if (!owner || owner.user_id !== auth.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  const { data, error } = await supabase
    .from("scans")
    .select(
      "id, status, progress_pct, error_message, completion_reason, zone_total, result_total, created_at, polygon, filters, operation"
    )
    .eq("id", id)
    .single();
  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let ingestProvenance: Record<string, unknown> | null = null;
  try {
    const admin = createAdminClient();
    const { data: ingest } = await admin
      .from("zone_ingest_runs")
      .select(
        "id, started_at, finished_at, status, portals, listings_fetched, listings_upserted, in_polygon_after, error_message, meta"
      )
      .eq("scan_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (ingest) ingestProvenance = ingest as Record<string, unknown>;
  } catch {
    /* optional */
  }

  return NextResponse.json({ ...data, ingestProvenance });
}
