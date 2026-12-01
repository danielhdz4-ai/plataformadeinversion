import { requireAppUser } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, siteBaseUrl, stripeConfigured } from "@/lib/stripe/server";
import { NextResponse } from "next/server";

export async function POST() {
  if (!stripeConfigured()) {
    return NextResponse.json({ error: "Portal de facturación no disponible" }, { status: 503 });
  }

  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminClient();
  const { data: subRow } = await admin
    .from("subscriptions")
    .select("provider_customer_id")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  const customerId = subRow?.provider_customer_id;
  if (!customerId) {
    return NextResponse.json({ error: "No hay cliente de facturación" }, { status: 400 });
  }

  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${siteBaseUrl()}/app/configuracion`,
  });

  return NextResponse.json({ url: session.url });
}