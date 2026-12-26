import { ADMIN_EMAILS } from "@/lib/admin";
import { isRealClientAuthEmail } from "@/lib/auth/qa-probe-email";
import { adminNewSignupEmail } from "@/lib/email/lifecycle-templates";
import { sendResendEmail } from "@/lib/email/resend";
import { isPlanId, PLANS, type PlanId } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

function adminNotifyInbox(): string {
  return (
    process.env.ADMIN_SIGNUP_NOTIFY_EMAIL?.trim() ||
    ADMIN_EMAILS[0] ||
    "admin.radarinversion@gmail.com"
  );
}

/** Aviso único al admin cuando un cliente real confirma cuenta / primer acceso con sesión. */
export async function notifyAdminNewSignupOnce(userId: string): Promise<{ sent: boolean; reason?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user?.email) {
    return { sent: false, reason: error?.message ?? "no_user" };
  }

  const user = data.user;
  const email = user.email!.trim();

  if (!isRealClientAuthEmail(email)) {
    return { sent: false, reason: "not_real_client" };
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  if (meta.admin_signup_notified_at) {
    return { sent: false, reason: "already_sent" };
  }

  const planRaw = meta.plan_intent;
  const planIntent =
    typeof planRaw === "string" && isPlanId(planRaw) ? PLANS[planRaw as PlanId].name : null;
  const name = (meta.full_name as string | undefined) ?? (meta.name as string | undefined);
  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [];
  const provider = providers[0] ?? (user.app_metadata?.provider as string | undefined) ?? "email";

  const tpl = adminNewSignupEmail({
    email,
    name,
    planIntent,
    createdAt: user.created_at,
    provider,
  });

  const result = await sendResendEmail({
    to: adminNotifyInbox(),
    subject: tpl.subject,
    html: tpl.html,
    replyTo: email,
    tags: [{ name: "kind", value: "admin-new-signup" }],
  });

  if (!result.ok) {
    console.warn("admin new signup email failed", userId, result.status, result.body);
    return { sent: false, reason: "resend_failed" };
  }

  await admin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...meta,
      admin_signup_notified_at: new Date().toISOString(),
    },
  });

  return { sent: true };
}