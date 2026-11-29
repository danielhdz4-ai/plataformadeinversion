import { NextRequest, NextResponse } from "next/server";
import { fetchActiveSubscriptions, sendAlertDigest } from "@/lib/email/alerts";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  // Recorta espacios/CR invisibles y comillas que pueden colarse al pegar el secreto.
  const clean = secret.trim().replace(/^["']|["']$/g, "");
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const qs = req.nextUrl.searchParams.get("secret")?.trim() ?? "";
  return bearer === clean || qs === clean;
}

/**
 * Envío de alertas por email.
 *
 * - `?freq=daily`  → suscripciones diarias (Vercel Cron 08:00).
 * - `?freq=weekly` → suscripciones semanales.
 * - `?freq=instant` → solo las creadas en la última hora (agrupadas para no spamear).
 * - `?id=<uuid>`   → fuerza el envío de una suscripción (pruebas / admin).
 */
export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const batch = new Date().toISOString();
  const freq = (req.nextUrl.searchParams.get("freq") ?? "daily").split(",");
  const onlyId = req.nextUrl.searchParams.get("id");
  const dryRun = req.nextUrl.searchParams.get("dry") === "1";

  try {
    let subs = await fetchActiveSubscriptions(freq);
    if (onlyId) subs = subs.filter((s) => s.id === onlyId);
    if (dryRun) {
      return NextResponse.json({ ok: true, dryRun: true, subscriptions: subs.length });
    }

    let sent = 0;
    const failed: string[] = [];
    for (const sub of subs) {
      try {
        sent += await sendAlertDigest(sub, { batch });
      } catch (e) {
        failed.push(`${sub.email}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return NextResponse.json({ ok: true, batch, subscriptions: subs.length, sent, failed: failed.slice(0, 5) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Si la tabla aún no existe, el cron no debe marcar error en producción.
    if (msg.includes("alert_subscriptions") || msg.includes("does not exist")) {
      return NextResponse.json({ ok: true, skipped: "alert tables missing" });
    }
    console.error("[cron/alerts]", msg);
    return NextResponse.json({ ok: false, error: "No se pudieron enviar las alertas." }, { status: 500 });
  }
}
