import { requireAppUser } from "@/lib/supabase/request-client";
import { getStripe, stripeConfigured } from "@/lib/stripe/server";
import { syncCheckoutSession } from "@/lib/stripe/sync";
import { NextResponse } from "next/server";

/** Respaldo si el webhook aún no está registrado en Stripe. */
export async function POST(req: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json({ error: "Stripe no configurado" }, { status: 503 });
  }

  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json()) as { session_id?: string };
  const sessionId = body.session_id?.trim();
  if (!sessionId) {
    return NextResponse.json({ error: "session_id requerido" }, { status: 400 });
  }

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.client_reference_id && session.client_reference_id !== auth.user.id) {
    return NextResponse.json({ error: "Sesión no pertenece a este usuario" }, { status: 403 });
  }

  const result = await syncCheckoutSession(session);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ ok: true, plan: result.plan });
}