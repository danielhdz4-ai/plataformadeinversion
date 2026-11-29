export async function sendResendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  tags?: { name: string; value: string }[];
}): Promise<{ ok: true; id?: string } | { ok: false; status: number; body: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Radar Inversión <alertas@radarinversion.com>";
  if (!key || !from) {
    return { ok: false, status: 0, body: "RESEND not configured" };
  }

  const to = Array.isArray(params.to) ? params.to : [params.to];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: params.subject,
      html: params.html,
      reply_to: params.replyTo,
      tags: params.tags,
    }),
  });

  if (!res.ok) {
    return { ok: false, status: res.status, body: await res.text() };
  }
  const json = (await res.json().catch(() => ({}))) as { id?: string };
  return { ok: true, id: json.id };
}
