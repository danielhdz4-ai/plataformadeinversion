import { OPPORTUNITY_FEED_DEFAULTS } from "@/lib/listing/opportunity-qualify";
import { SALE_PRICE_CEILING, SALE_PRICE_FLOOR } from "@/lib/listing/price-sanity";
import { cachedOpportunityCount } from "@/lib/listing/opportunity-feed-cache";
import {
  dbErrorFromUnknown,
  ensureSupabaseReachable,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Contador del catálogo en vivo. Solo cabeceras + COUNT: milisegundos.
 * Evita que el titular de inicio espere al lote completo de oportunidades.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }
  const reach = await ensureSupabaseReachable();
  if (!reach.ok) return NextResponse.json(reach.body, { status: reach.status });

  const supabase = await getDbClient();
  const cp = req.nextUrl.searchParams.get("cp")?.replace(/\D/g, "").slice(0, 5) ?? null;
  const freshSince = new Date(
    Date.now() - OPPORTUNITY_FEED_DEFAULTS.maxScrapedAgeDays * 86400000
  ).toISOString();

  try {
    const total = await cachedOpportunityCount(`api-count:${cp ?? "es"}`, async () => {
      let q = supabase
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
        .eq("operation", "sale")
        .eq("is_opportunity", true)
        .gte("price", SALE_PRICE_FLOOR)
        .lte("price", SALE_PRICE_CEILING)
        .gte("scraped_at", freshSince);
      if (cp) q = q.eq("postal_code", cp);
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    });

    const res = NextResponse.json({
      total,
      cp,
      generatedAt: new Date().toISOString(),
    });
    res.headers.set("Cache-Control", "private, max-age=60, stale-while-revalidate=300");
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/opportunities/count", message), code: "DB" },
      { status: 500 }
    );
  }
}
