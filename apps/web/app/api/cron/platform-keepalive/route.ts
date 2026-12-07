import {
  backfillListableUntilDeadline,
  countListableTrue,
} from "@/lib/listing/backfill-listable.server";
import { isCronAuthorized } from "@/lib/ops/authorize-cron";
import { probeSupabaseLight, supabaseHostFromEnv } from "@/lib/ops/verify-supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Vercel Cron: despierta Supabase + comprueba que la BD responde.
 * Programar cada 4–6 h para reducir pausas por inactividad en free tier.
 */
export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const probe = await probeSupabaseLight();
  const body = {
    ok: probe.reachable && probe.listingsOk,
    keepalive: true,
    host: supabaseHostFromEnv(),
    listingsCount: probe.listingsCount,
    error: probe.error,
    at: new Date().toISOString(),
  };

  if (!body.ok) {
    console.error("[platform-keepalive]", JSON.stringify(body));
    return NextResponse.json(body, { status: 503 });
  }

  let backfill: Record<string, unknown> | null = null;
  try {
    const admin = createAdminClient();
    const before = await countListableTrue(admin);
  const target = Number(process.env.LISTABLE_BACKFILL_MIN ?? 1200);
    if ((before ?? 0) < target) {
      const run = await backfillListableUntilDeadline(admin, 0, Date.now() + 260_000);
      const after = await countListableTrue(admin);
      backfill = { ...run, listableTrueBefore: before, listableTrueAfter: after };
    }
  } catch (e) {
    backfill = { error: e instanceof Error ? e.message : String(e) };
  }

  return NextResponse.json({ ...body, backfill });
}