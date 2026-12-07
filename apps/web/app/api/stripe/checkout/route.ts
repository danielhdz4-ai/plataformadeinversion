import { requireAppUser } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanId, PLANS, type PlanId } from "@/lib/plans";
import { getStripe, siteBaseUrl, stripeConfigured } from "@/lib/stripe/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json({ error: "Cobro con tarjeta no configurado" }, { status: 503 });
  }

  let body: { plan?: string } = {};
  try {
    const text = await req.text();
    if (!text.trim()) {
      return NextResponse.json({ error: "Plan no válido" }, { status: 400 });
    }
    body = JSON.parse(text) as { plan?: string };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const planId = body.plan;
  if (!planId || !isPlanId(planId) || planId === "free") {
    return NextResponse.json({ error: "Plan no válido" }, { status: 400 });
  }

  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const plan = PLANS[planId as PlanId];
  const stripe = getStripe();
  const base = siteBaseUrl();

  let customerId: string | undefined;
  const admin = createAdminClient();
  const { data: subRow } = await admin
    .from("subscriptions")
    .select("provider_customer_id")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (subRow?.provider_customer_id) customerId = subRow.provider_customer_id;

  const priceId =
    planId === "starter"
      ? process.env.STRIPE_PRICE_STARTER?.trim()
      : process.env.STRIPE_PRICE_PLUS?.trim();

  const lineItems = priceId
    ? [{ price: priceId, quantity: 1 }]
    : [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: plan.priceMonthlyEur * 100,
            recurring: { interval: "month" as const },
            product_data: {
              name: `Radar Inversión — ${plan.name}`,
              metadata: { plan_id: planId },
            },
          },
        },
      ];

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    customer_email: customerId ? undefined : auth.user.email ?? undefined,
    client_reference_id: auth.user.id,
    line_items: lineItems,
    subscription_data: {
      metadata: { user_id: auth.user.id, plan_id: planId },
    },
    metadata: { user_id: auth.user.id, plan_id: planId },
    success_url: `${base}/app/configuracion?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/app/premium?checkout=cancel&plan=${planId}`,
    allow_promotion_codes: true,
  });

  if (!session.url) {
    return NextResponse.json({ error: "No se pudo iniciar el pago" }, { status: 500 });
  }

  return NextResponse.json({ url: session.url });
}