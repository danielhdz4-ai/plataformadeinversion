import { requireAppUser } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

/** Gestión de suscripción (sin Stripe hasta integración de cobro). */
export async function POST(req: Request) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json()) as { action?: "cancel" | "resume" | "downgrade_free" };
  const action = body.action;
  if (!action) {
    return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
  }

  const admin = createAdminClient();

  if (action === "cancel") {
    const { error } = await admin
      .from("subscriptions")
      .update({
        cancel_at_period_end: true,
        status: "active",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ ok: true, cancel_at_period_end: true });
  }

  if (action === "resume") {
    const { error } = await admin
      .from("subscriptions")
      .update({
        cancel_at_period_end: false,
        status: "active",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ ok: true, cancel_at_period_end: false });
  }

  if (action === "downgrade_free") {
    const { error } = await admin
      .from("subscriptions")
      .upsert(
        {
          user_id: auth.user.id,
          plan: "free",
          status: "active",
          cancel_at_period_end: false,
          provider: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ ok: true, plan: "free" });
  }

  return NextResponse.json({ error: "Acción no soportada" }, { status: 400 });
}