import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { type PlanId, isPlanId } from "@/lib/plans";
import { planIdFromStripeMetadata } from "@/lib/stripe/server";

function statusFromStripe(status: Stripe.Subscription.Status): string {
  if (status === "canceled" || status === "unpaid") return "canceled";
  if (status === "past_due") return "past_due";
  if (status === "trialing") return "trialing";
  if (status === "incomplete" || status === "incomplete_expired") return "incomplete";
  return "active";
}

function resolvePlan(sub: Stripe.Subscription): PlanId {
  const fromMeta = planIdFromStripeMetadata(sub.metadata);
  if (fromMeta && fromMeta !== "free") return fromMeta;

  const item = sub.items.data[0];
  const product = item?.price?.product;
  if (product && typeof product !== "string" && !product.deleted && "metadata" in product) {
    const fromProduct = planIdFromStripeMetadata(product.metadata);
    if (fromProduct && fromProduct !== "free") return fromProduct;
  }

  const amount = item?.price?.unit_amount;
  if (amount === 3900) return "plus";
  if (amount === 2900) return "starter";
  return "starter";
}

export async function syncStripeSubscriptionToDb(sub: Stripe.Subscription, fallbackUserId?: string) {
  const userId = sub.metadata?.user_id ?? fallbackUserId;
  if (!userId) return { ok: false as const, error: "missing user_id" };

  const plan = resolvePlan(sub);
  if (!isPlanId(plan)) return { ok: false as const, error: "invalid plan" };

  const admin = createAdminClient();
  const periodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null;

  const row = {
    user_id: userId,
    plan: sub.status === "canceled" || sub.status === "unpaid" ? "free" : plan,
    status: statusFromStripe(sub.status),
    provider: "stripe",
    provider_customer_id: customerId,
    provider_subscription_id: sub.id,
    current_period_end: periodEnd,
    cancel_at_period_end: sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  };

  const { error } = await admin.from("subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, plan: row.plan };
}

export async function syncCheckoutSession(session: Stripe.Checkout.Session) {
  if (session.mode !== "subscription") return { ok: false as const, error: "not subscription" };
  const userId = session.client_reference_id ?? session.metadata?.user_id;
  const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!userId || !subId) return { ok: false as const, error: "missing refs" };

  const stripe = (await import("@/lib/stripe/server")).getStripe();
  const sub = await stripe.subscriptions.retrieve(subId);
  return syncStripeSubscriptionToDb(sub, userId);
}

export type SyncResult = Awaited<ReturnType<typeof syncStripeSubscriptionToDb>>;