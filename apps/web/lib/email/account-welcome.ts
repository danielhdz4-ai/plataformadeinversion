import { accountWelcomeEmail } from "@/lib/email/lifecycle-templates";
import { sendResendEmail } from "@/lib/email/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanId, type PlanId } from "@/lib/plans";

/** Envía el correo de bienvenida una sola vez por usuario (flag en user_metadata). */
export async function sendAccountWelcomeOnce(userId: string): Promise<{ sent: boolean; reason?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user?.email) {
    return { sent: false, reason: error?.message ?? "no_user" };
  }

  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  if (meta.welcome_email_sent_at) {
    return { sent: false, reason: "already_sent" };
  }

  const planRaw = meta.plan_intent;
  const planIntent = typeof planRaw === "string" && isPlanId(planRaw) ? (planRaw as PlanId) : null;
  const name = (meta.full_name as string | undefined) ?? (meta.name as string | undefined);

  const tpl = accountWelcomeEmail({ name, planIntent });
  const result = await sendResendEmail({
    to: data.user.email,
    subject: tpl.subject,
    html: tpl.html,
    tags: [{ name: "kind", value: "account-welcome" }],
  });

  if (!result.ok) {
    console.warn("account welcome email failed", userId, result.status, result.body);
    return { sent: false, reason: "resend_failed" };
  }

  await admin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...meta,
      welcome_email_sent_at: new Date().toISOString(),
    },
  });

  return { sent: true };
}