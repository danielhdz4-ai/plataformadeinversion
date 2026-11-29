import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title: string, message: string) {
  return new NextResponse(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${title} · Radar Inversión</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f7f5f1;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#101418">
<div style="max-width:460px;padding:40px 28px;background:#fff;border:1px solid #e6e2dc;border-radius:20px;text-align:center">
<div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#c2410c;font-weight:700;margin-bottom:16px">● Radar Inversión</div>
<h1 style="margin:0 0 10px;font-size:22px">${title}</h1>
<p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#5b6672">${message}</p>
<a href="${SITE}" style="display:inline-block;background:#101418;color:#fff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:999px">Ir a Radar Inversión</a>
</div></body></html>`,
    { status: 200, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

async function handle(token: string | null, resume: boolean) {
  if (!token || !UUID.test(token)) {
    return page("Enlace no válido", "El enlace de baja está incompleto o ha caducado.");
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("alert_subscriptions")
    .select("id, email, paused")
    .eq("unsubscribe_token", token)
    .maybeSingle();

  if (error || !data) {
    return page("Enlace no válido", "No encontramos esta alerta. Puede que ya se haya dado de baja.");
  }
  const { error: upErr } = await admin
    .from("alert_subscriptions")
    .update({ paused: !resume })
    .eq("id", data.id);
  if (upErr) {
    return page("Algo ha fallado", "No hemos podido actualizar tu alerta. Inténtalo de nuevo en unos minutos.");
  }
  await admin.from("alert_deliveries").insert({
    subscription_id: data.id,
    email: data.email,
    kind: "unsubscribe",
    status: resume ? "sent" : "sent",
  });
  return resume
    ? page("Alertas reactivadas", "Volverás a recibir oportunidades que cumplan tus filtros.")
    : page("Baja confirmada", "Ya no recibirás más alertas en este correo. Puedes activarlas de nuevo cuando quieras desde la plataforma.");
}

export async function GET(req: NextRequest) {
  return handle(req.nextUrl.searchParams.get("token"), false);
}

export async function POST(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const resume = req.nextUrl.searchParams.get("resume") === "1";
  return handle(token, resume);
}
