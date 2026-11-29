import { sendResendEmail } from "@/lib/email/resend";
import { LEGAL } from "@/lib/legal-config";

const CONTACT_TO = process.env.CONTACT_TO_EMAIL?.trim() || LEGAL.email;

function row(label: string, value: string | number | boolean | null | undefined) {
  if (value === undefined || value === null || value === "") return "";
  return `<tr><td style="padding:4px 12px 4px 0;font-weight:600;">${label}</td><td>${String(value)}</td></tr>`;
}

export async function notifyOwnerLead(fields: Record<string, unknown>, replyTo: string) {
  const rows = Object.entries(fields)
    .map(([k, v]) => row(k, typeof v === "object" ? JSON.stringify(v) : (v as string | number | boolean)))
    .join("");
  const html = `<h2>Nuevo lead propietario</h2><table>${rows}</table>`;
  const toUser = await sendResendEmail({
    to: replyTo,
    subject: "Hemos recibido tu solicitud — Radar Inversión",
    html: `<p>Hemos recibido tu solicitud. La revisaremos y te responderemos a este correo.</p><p><em>Valoración orientativa, no vinculante y no es una tasación oficial.</em></p>`,
    replyTo: CONTACT_TO,
  });
  const toOps = await sendResendEmail({
    to: CONTACT_TO,
    subject: `[Propietario] ${fields.asset_type ?? "activo"}`,
    html,
    replyTo,
  });
  return { toUser, toOps };
}

export async function notifyInvestorLead(fields: Record<string, unknown>, replyTo: string) {
  const rows = Object.entries(fields)
    .map(([k, v]) => row(k, Array.isArray(v) ? v.join(", ") : (v as string | number | boolean)))
    .join("");
  const html = `<h2>Nuevo interés inversor</h2><table>${rows}</table>`;
  await sendResendEmail({
    to: replyTo,
    subject: "Registro recibido — red de inversores",
    html: `<p>Hemos registrado tu interés. Te contactaremos si encaja con oportunidades confidenciales.</p>`,
    replyTo: CONTACT_TO,
  });
  await sendResendEmail({
    to: CONTACT_TO,
    subject: `[Inversor] Alta red patrimonial`,
    html,
    replyTo,
  });
}