import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertAlertQuota } from "@/lib/platform/alert-quota";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { createClient } from "@/lib/supabase/server";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { sendAlertWelcome, type AlertSubscription } from "@/lib/email/alerts";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  zoneType: z.enum(["cp", "city"]).default("cp"),
  postalCodes: z.array(z.string().regex(/^\d{5}$/)).max(60).default([]),
  citySlug: z.string().min(2).max(60).nullable().optional(),
  maxPrice: z.number().int().positive().max(20_000_000).nullable().optional(),
  minSqm: z.number().int().positive().max(2000).nullable().optional(),
  minScore: z.number().int().min(0).max(100).default(55),
  minRoi: z.number().min(0).max(100).nullable().optional(),
  frequency: z.enum(["instant", "daily", "weekly"]).default("daily"),
  email: z.string().email(),
});

/** Lista las alertas del usuario autenticado. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("alert_subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) {
    if (error.message.includes("does not exist")) return NextResponse.json({ alerts: [] });
    return NextResponse.json({ error: publicDbError("api/alerts GET", error.message) }, { status: 500 });
  }
  return NextResponse.json({ alerts: data ?? [] });
}

/** Crea (o actualiza si ya existe una idéntica) una alerta y envía el email de bienvenida. */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los filtros de la alerta." }, { status: 400 });
  }
  const b = parsed.data;
  if (b.zoneType === "cp" && b.postalCodes.length === 0) {
    return NextResponse.json({ error: "Añade al menos un código postal." }, { status: 400 });
  }
  if (b.zoneType === "city" && !b.citySlug) {
    return NextResponse.json({ error: "Indica la ciudad de la alerta." }, { status: 400 });
  }

  const { planId, isAdmin } = await getRequestPlanContext();
  const effectivePlan = isAdmin ? "plus" : planId;
  const quota = await assertAlertQuota(user.id, effectivePlan);
  if (!quota.ok) {
    return NextResponse.json(
      {
        error:
          quota.limit === 0
            ? "Tu plan no incluye alertas por email. Actualiza a Starter o Plus."
            : `Has alcanzado el límite de ${quota.limit} alertas activas en tu plan.`,
        code: "ALERT_LIMIT",
        used: quota.used,
        limit: quota.limit,
      },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("alert_subscriptions")
    .insert({
      user_id: user.id,
      email: b.email.toLowerCase(),
      zone_type: b.zoneType,
      postal_codes: b.zoneType === "cp" ? b.postalCodes : [],
      city_slug: b.zoneType === "city" ? b.citySlug : null,
      max_price: b.maxPrice ?? null,
      min_sqm: b.minSqm ?? null,
      min_score: b.minScore,
      min_roi: b.minRoi ?? null,
      frequency: b.frequency,
      channel: b.frequency,
    })
    .select("*")
    .single();

  if (error) {
    if (error.message.includes("does not exist")) {
      return NextResponse.json({ error: "Las alertas aún no están disponibles." }, { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/alerts POST", error.message, { userMessage: "No se pudo crear la alerta." }) },
      { status: 500 }
    );
  }

  // Bienvenida (no bloquea la respuesta).
  sendAlertWelcome(data as AlertSubscription).catch((e) => console.warn("[alerts] welcome", e));

  return NextResponse.json({ ok: true, alert: data });
}

/** Pausa / reanuda / edita frecuencia. */
export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schema = z.object({
    id: z.string().uuid(),
    paused: z.boolean().optional(),
    frequency: z.enum(["instant", "daily", "weekly"]).optional(),
    minScore: z.number().int().min(0).max(100).optional(),
    maxPrice: z.number().int().positive().nullable().optional(),
  });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (parsed.data.paused === false) {
    const { planId, isAdmin } = await getRequestPlanContext();
    const quota = await assertAlertQuota(user.id, isAdmin ? "plus" : planId);
    if (!quota.ok) {
      return NextResponse.json(
        {
          error: `Has alcanzado el límite de ${quota.limit} alertas activas en tu plan.`,
          code: "ALERT_LIMIT",
        },
        { status: 403 }
      );
    }
  }
  if (parsed.data.paused != null) patch.paused = parsed.data.paused;
  if (parsed.data.frequency) patch.frequency = parsed.data.frequency;
  if (parsed.data.minScore != null) patch.min_score = parsed.data.minScore;
  if (parsed.data.maxPrice !== undefined) patch.max_price = parsed.data.maxPrice;

  const { error } = await supabase
    .from("alert_subscriptions")
    .update(patch)
    .eq("id", parsed.data.id)
    .eq("user_id", user.id);
  if (error) {
    return NextResponse.json({ error: publicDbError("api/alerts PATCH", error.message) }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "id requerido" }, { status: 400 });
  }
  const { error } = await supabase.from("alert_subscriptions").delete().eq("id", id).eq("user_id", user.id);
  if (error) {
    return NextResponse.json({ error: publicDbError("api/alerts DELETE", error.message) }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
