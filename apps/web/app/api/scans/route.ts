import { SCAN_API_OPERATIONS, assertScanOperationAllowed } from "@/lib/scan/allowed-operations";
import { validateScanPolygon } from "@/lib/scan/validate-scan-polygon";
import { assertScanHourlyCreateLimit } from "@/lib/platform/scan-hourly-limit";
import { assertScanQuota } from "@/lib/platform/scan-quota";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const filtersSchema = z
  .object({
    priceMin: z.coerce.number().min(0).optional(),
    priceMax: z.coerce.number().min(0).optional(),
    bedroomsMin: z.coerce.number().min(0).optional(),
    allowedBedrooms: z.array(z.coerce.number().int().min(0).max(20)).optional(),
    bedroomsMinPlus: z.coerce.number().int().min(1).nullable().optional(),
    sqmMin: z.coerce.number().min(0).optional(),
    sqmMax: z.coerce.number().min(0).optional(),
    allowedBathrooms: z.array(z.coerce.number().int().min(0).max(20)).optional(),
    bathroomsMinPlus: z.coerce.number().int().min(1).nullable().optional(),
    sourcePortals: z.array(z.string()).optional(),
    minRoiGross: z.coerce.number().min(0).max(100).optional(),
    onlyWithRoi: z.boolean().optional(),
  })
  .passthrough();

const bodySchema = z.object({
  polygon: z.object({
    type: z.literal("Polygon"),
    coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
  }),
  filters: filtersSchema.optional(),
  operation: z.enum(SCAN_API_OPERATIONS).default("buy_to_rent"),
});

export async function GET() {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }
  const supabase = await getDbClient();
  const { data, error } = await supabase
    .from("scans")
    .select("id, status, operation, filters, polygon, created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) {
    return NextResponse.json(
      { error: publicDbError("api/scans GET", error.message), code: "DB" },
      { status: 500 }
    );
  }

  const STALE_SCAN_MS = 10 * 60 * 1000;
  const now = Date.now();
  for (const row of data ?? []) {
    const st = String(row.status ?? "");
    if (st !== "pending" && st !== "running") continue;
    const created = row.created_at ? Date.parse(String(row.created_at)) : NaN;
    if (!Number.isFinite(created) || now - created <= STALE_SCAN_MS) continue;
    await supabase
      .from("scans")
      .update({
        status: "failed",
        completion_reason: "stale_timeout",
      })
      .eq("id", row.id as string)
      .eq("user_id", auth.user.id);
    (row as { status?: string }).status = "failed";
  }
  const ids = (data ?? []).map((s) => s.id as string);
  const counts = new Map<string, number>();
  if (ids.length) {
    const { data: res } = await supabase.from("scan_results").select("scan_id").in("scan_id", ids);
    for (const row of res ?? []) {
      const id = row.scan_id as string;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  const items = (data ?? []).map((s) => {
    const filters = (s.filters ?? {}) as Record<string, unknown>;
    return {
      id: s.id as string,
      status: s.status as string,
      operation: s.operation as string,
      createdAt: s.created_at as string,
      created_at: s.created_at as string,
      resultsCount: counts.get(s.id as string) ?? 0,
      radiusKm: typeof filters.radiusKm === "number" ? filters.radiusKm : null,
      placeLabel: typeof filters.placeLabel === "string" ? filters.placeLabel : null,
    };
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }
  const supabase = await getDbClient();
  const user = auth.user;
  const { planId, isAdmin } = await getRequestPlanContext();
  if (!isAdmin) {
    const quota = await assertScanQuota(user.id, planId);
    if (!quota.ok) {
      const msg =
        quota.limit === 0
          ? "Los scans por zona requieren un plan de pago."
          : `Has usado tu scan gratuito de este mes (${quota.used}/${quota.limit}). Mejora tu plan para seguir.`;
      return NextResponse.json({ error: msg, code: "SCAN_LIMIT" }, { status: 402 });
    }
    const hourly = await assertScanHourlyCreateLimit(user.id);
    if (!hourly.ok) {
      return NextResponse.json(
        {
          error: `Demasiados análisis en la última hora (${hourly.used}/${hourly.limit}). Espera un poco antes de crear otro.`,
          code: "SCAN_HOURLY_LIMIT",
        },
        { status: 429 }
      );
    }
  }

  const json = await req.json();
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Los datos del análisis no son válidos.", code: "VALIDATION" }, { status: 400 });
  }

  const opCheck = assertScanOperationAllowed(parsed.data.operation);
  if (!opCheck.ok) {
    return NextResponse.json({ error: opCheck.message, code: "OPERATION_UNSUPPORTED" }, { status: 400 });
  }

  const polyCheck = validateScanPolygon(parsed.data.polygon);
  if (!polyCheck.ok) {
    return NextResponse.json(
      { error: polyCheck.message, code: polyCheck.code, areaKm2: polyCheck.areaKm2 },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("scans")
    .insert({
      user_id: user.id,
      polygon: parsed.data.polygon,
      filters: parsed.data.filters ?? {},
      operation: parsed.data.operation,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: publicDbError("api/scans POST", error.message, {
          userMessage: "No se pudo crear el análisis. Inténtalo de nuevo.",
        }),
        code: "DB",
      },
      { status: 500 }
    );
  }
  return NextResponse.json({ scanId: data.id, status: "pending" });
}
