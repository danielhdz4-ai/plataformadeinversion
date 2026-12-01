/**
 * Manual: pnpm dlx tsx scripts/send-welcome-cli.ts email@example.com
 * (desde apps/web, con RESEND en .env.local o variables de Vercel)
 */
import { accountWelcomeEmail } from "../lib/email/lifecycle-templates";
import { sendResendEmail } from "../lib/email/resend";

const to = process.argv[2]?.trim();
if (!to) {
  console.error("uso: pnpm dlx tsx scripts/send-welcome-cli.ts email");
  process.exit(1);
}

const tpl = accountWelcomeEmail({ planIntent: "free" });
const result = await sendResendEmail({
  to,
  subject: tpl.subject,
  html: tpl.html,
  tags: [{ name: "kind", value: "account-welcome" }],
});
console.log(
  JSON.stringify({
    ok: result.ok,
    to,
    ...(result.ok ? { id: result.id } : { status: result.status, body: result.body.slice(0, 120) }),
  }),
);
process.exit(result.ok ? 0 : 1);