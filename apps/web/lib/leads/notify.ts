import { investorLeadAckEmail, investorLeadOpsEmail, ownerLeadAckEmail, ownerLeadOpsEmail } from "@/lib/email/lifecycle-templates";
import { sendResendEmail } from "@/lib/email/resend";
import { LEGAL } from "@/lib/legal-config";

const CONTACT_TO = process.env.CONTACT_TO_EMAIL?.trim() || LEGAL.email;

export async function notifyOwnerLead(fields: Record<string, unknown>, replyTo: string) {
  const ack = ownerLeadAckEmail();
  const ops = ownerLeadOpsEmail(fields);
  const toUser = await sendResendEmail({
    to: replyTo,
    subject: ack.subject,
    html: ack.html,
    replyTo: CONTACT_TO,
    tags: [{ name: "kind", value: "lead-owner-ack" }],
  });
  const toOps = await sendResendEmail({
    to: CONTACT_TO,
    subject: ops.subject,
    html: ops.html,
    replyTo,
    tags: [{ name: "kind", value: "lead-owner-ops" }],
  });
  return { toUser, toOps };
}

export async function notifyInvestorLead(fields: Record<string, unknown>, replyTo: string) {
  const ack = investorLeadAckEmail();
  const ops = investorLeadOpsEmail(fields);
  await sendResendEmail({
    to: replyTo,
    subject: ack.subject,
    html: ack.html,
    replyTo: CONTACT_TO,
    tags: [{ name: "kind", value: "lead-investor-ack" }],
  });
  await sendResendEmail({
    to: CONTACT_TO,
    subject: ops.subject,
    html: ops.html,
    replyTo,
    tags: [{ name: "kind", value: "lead-investor-ops" }],
  });
}