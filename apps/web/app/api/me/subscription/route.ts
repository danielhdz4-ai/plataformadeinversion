import { requireAppUser } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, stripeConfigured } from "@/lib/stripe/server";
import { NextResponse } from "next/server";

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
  const { data: row } = await admin
    .from("subscriptions")
    .select("provider, provider_subscription_id, plan")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  const stripeSubId = row?.provider_subscription_id;
  const useStripe = stripeConfigured() && row?.provider === "stripe" && stripeSubId;

  if (useStripe && (action === "cancel" || action === "resume")) {
    const stripe = getStripe();
    try {
      await stripe.subscriptions.update(stripeSubId, {
        cancel_at_period_end: action === "cancel",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Stripe";
      return NextResponse.json({ error: msg }, { status: 502 });
    }
    const { error } = await admin
      .from("subscriptions")
      .update({
        cancel_at_period_end: action === "cancel",
        status: "active",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", auth.user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ ok: true, cancel_at_period_end: action === "cancel" });
  }

  if (useStripe && action === "downgrade_free") {
    try {
      const stripe = getStripe();
      await stripe.subscriptions.cancel(stripeSubId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Stripe";
      return NextResponse.json({ error: msg }, { status: 502 });
    }
  }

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
          provider: useStripe ? null : row?.provider ?? null,
          provider_subscription_id: useStripe ? null : undefined,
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