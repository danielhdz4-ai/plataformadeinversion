import { createPublicClient } from "@/lib/supabase/public";
import { NextResponse } from "next/server";

export const revalidate = 300;

/** Contadores canónicos (`catalog_stats` RPC) para home y marketing. */
export async function GET() {
  const supabase = createPublicClient();
  if (!supabase) {
    return NextResponse.json({ error: "db_unavailable" }, { status: 503 });
  }
  const { data, error } = await supabase.rpc("catalog_stats", { p_cp: null });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const row = (data ?? {}) as Record<string, number>;
  return NextResponse.json({
    saleActiveTotal: row.sale_active_total ?? 0,
    withAnalysis: row.with_analysis ?? 0,
    verifiedDiscount: row.verified_discount ?? 0,
    new7d: row.new_7d ?? 0,
  });
}