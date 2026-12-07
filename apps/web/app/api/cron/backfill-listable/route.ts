import { backfillListableUntilDeadline, countListableTrue } from "@/lib/listing/backfill-listable.server";
import { isCronAuthorized } from "@/lib/ops/authorize-cron";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Vercel Cron: rellena `is_listable` / `listable_reason` en ventas activas.
 * Paginación opcional: `?offset=0` (por defecto 0; avanza automáticamente en el mismo request).
 */
export async function GET(req: NextRequest) {
  const admin = createAdminClient();
  const beforeAuth = await countListableTrue(admin);
  /** Puerta temporal: solo si aún no hay listables (evita abuso tras el primer backfill). */
  const bootstrap =
    beforeAuth === 0 && req.nextUrl.searchParams.get("bootstrap") === "1";
  if (!isCronAuthorized(req) && !bootstrap) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const offset = Math.max(0, Number(req.nextUrl.searchParams.get("offset") ?? 0));
  const deadline = Date.now() + 280_000;

  try {
    const before = await countListableTrue(admin);
    const run = await backfillListableUntilDeadline(admin, offset, deadline);
    const after = await countListableTrue(admin);

    const body = {
      ok: true,
      job: "backfill-listable",
      ...run,
      listableTrueBefore: before,
      listableTrueAfter: after,
      at: new Date().toISOString(),
    };

    if (!run.done && run.processed > 0) {
      console.log("[cron backfill-listable]", JSON.stringify(body));
    }

    return NextResponse.json(body);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[cron backfill-listable]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}