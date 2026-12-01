import type Stripe from "stripe";
import { planActivatedEmail, planCanceledEmail } from "@/lib/email/lifecycle-templates";
import { sendResendEmail } from "@/lib/email/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanId, type PlanId } from "@/lib/plans";
import type { SyncResult } from "@/lib/stripe/sync";

function displayName(meta: Record<string, unknown>) {
  return (meta.full_name as string | undefined) ?? (meta.name as string | undefined);
}

async function userEmail(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user?.email) return null;
  return { email: data.user.email, name: displayName((data.user.user_metadata ?? {}) as Record<string, unknown>) };
}

export async function notifySubscriptionAfterCheckout(
  session: Stripe.Checkout.Session,
  sync: SyncResult,
): Promise<void> {
  if (!sync.ok || sync.plan === "free") return;
  const userId = session.client_reference_id ?? session.metadata?.user_id;
  if (!userId || !isPlanId(sync.plan)) return;

  const u = await userEmail(userId);
  if (!u) return;

  const tpl = planActivatedEmail({ planId: sync.plan as PlanId, name: u.name });
  const result = await sendResendEmail({
    to: u.email,
    subject: tpl.subject,
    html: tpl.html,
    tags: [{ name: "kind", value: "plan-activated" }],
  });
  if (!result.ok) console.warn("plan activated email", userId, result.status, result.body);
}

export async function notifySubscriptionChange(
  eventType: string,
  sub: Stripe.Subscription,
  sync: SyncResult,
): Promise<void> {
  const userId = sub.metadata?.user_id;
  if (!userId) return;
  const u = await userEmail(userId);
  if (!u) return;

  if (eventType === "customer.subscription.deleted" || (sync.ok && sync.plan === "free")) {
    const periodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null;
    const tpl = planCanceledEmail({ name: u.name, periodEnd });
    const result = await sendResendEmail({
      to: u.email,
      subject: tpl.subject,
      html: tpl.html,
      tags: [{ name: "kind", value: "plan-canceled" }],
    });
    if (!result.ok) console.warn("plan canceled email", userId, result.status, result.body);
    return;
  }

}