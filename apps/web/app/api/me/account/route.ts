import { PLAN_LIST } from "@/lib/plans";
import { requireAppUser } from "@/lib/supabase/request-client";
import { NextResponse } from "next/server";

type SubscriptionRow = {
  plan: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
  provider: string | null;
  provider_customer_id: string | null;
};

export async function GET() {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const { data: authUser, error: userErr } = await auth.supabase.auth.getUser();
  if (userErr || !authUser.user) {
    return NextResponse.json({ error: "Sesión no válida" }, { status: 401 });
  }

  const u = authUser.user;
  const { data: sub, error: subErr } = await auth.supabase
    .from("subscriptions")
    .select("plan, status, cancel_at_period_end, current_period_end, provider, provider_customer_id")
    .eq("user_id", u.id)
    .maybeSingle();

  const subscription: SubscriptionRow = sub ?? {
    plan: "free",
    status: "active",
    cancel_at_period_end: false,
    current_period_end: null,
    provider: null,
    provider_customer_id: null,
  };

  const planMeta = PLAN_LIST.find((p) => p.id === subscription.plan) ?? PLAN_LIST[0]!;

  return NextResponse.json({
    id: u.id,
    email: u.email,
    fullName: (u.user_metadata?.full_name as string | undefined) ?? "",
    createdAt: u.created_at,
    isAdmin: u.app_metadata?.role === "admin",
    subscription: {
      ...subscription,
      planName: planMeta.name,
      priceMonthlyEur: planMeta.priceMonthlyEur,
    },
    subscriptionsTableReady: !subErr || !subErr.message.includes("does not exist"),
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json()) as { fullName?: string };
  const fullName = body.fullName?.trim().slice(0, 120) ?? "";

  const { data, error } = await auth.supabase.auth.updateUser({
    data: { full_name: fullName || undefined },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    fullName: (data.user?.user_metadata?.full_name as string | undefined) ?? fullName,
  });
}