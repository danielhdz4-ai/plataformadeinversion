import { createAdminClient } from "@/lib/supabase/admin";
import { sendResendEmail } from "@/lib/email/resend";
import { alertDigestEmail, alertWelcomeEmail, type AlertListing } from "@/lib/email/alerts-templates";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

export type AlertSubscription = {
  id: string;
  email: string;
  zone_type: string;
  postal_codes: string[] | null;
  city_slug: string | null;
  max_price: number | null;
  min_sqm: number | null;
  min_score: number | null;
  min_roi: number | null;
  frequency: "instant" | "daily" | "weekly" | string;
  paused: boolean;
  unsubscribe_token: string;
  last_listing_ids: string[] | null;
  last_sent_at: string | null;
};

export function zoneLabel(sub: AlertSubscription): string {
  if (sub.city_slug) return titleCity(sub.city_slug);
  const cps = (sub.postal_codes ?? []).filter(Boolean);
  if (cps.length === 0) return "toda España";
  if (cps.length <= 3) return `CP ${cps.join(", ")}`;
  return `${cps.length} códigos postales`;
}

function titleCity(slug: string) {
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function links(sub: AlertSubscription) {
  return {
    unsubscribeUrl: `${SITE}/api/alerts/unsubscribe?token=${sub.unsubscribe_token}`,
    preferencesUrl: `${SITE}/app/alertas`,
  };
}

/** Busca oportunidades nuevas para una alerta (RPC alert_matches). */
export async function matchListings(sub: AlertSubscription, limit = 8): Promise<AlertListing[]> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("alert_matches", {
    p_postal_codes: sub.postal_codes ?? [],
    p_city_slug: sub.city_slug ?? null,
    p_max_price: sub.max_price ?? null,
    p_min_sqm: sub.min_sqm ?? null,
    p_min_score: sub.min_score ?? 55,
    p_min_roi: sub.min_roi ?? null,
    p_exclude_ids: sub.last_listing_ids ?? [],
    p_limit: limit,
  });
  if (error) {
    console.warn("[alerts] alert_matches", error.message);
    return [];
  }
  return (data ?? []) as AlertListing[];
}

async function logDelivery(
  supabase: ReturnType<typeof createAdminClient>,
  args: {
    subscriptionId: string | null;
    email: string | null;
    kind: string;
    status: string;
    listingIds?: string[];
    batch?: string | null;
    error?: string | null;
  }
) {
  const { error } = await supabase.from("alert_deliveries").insert({
    subscription_id: args.subscriptionId,
    email: args.email,
    kind: args.kind,
    status: args.status,
    listing_ids: args.listingIds ?? [],
    // La columna solo guarda el epoch del batch de cron; otros orígenes van sin batch.
    batch: /^\d+$/.test(String(args.batch ?? "")) ? Number(args.batch) : null,
    error: args.error ?? null,
  });
  // La auditoría nunca debe tumbar el envío: solo lo registramos en logs.
  if (error) console.warn("[alerts] audit", error.message);
}

/** Envía el digest de una alerta con sus coincidencias. Devuelve cuántas envió. */
export async function sendAlertDigest(sub: AlertSubscription, opts: { batch?: string | null } = {}) {
  const admin = createAdminClient();
  const listings = await matchListings(sub);
  if (listings.length === 0) {
    await logDelivery(admin, {
      subscriptionId: sub.id,
      email: sub.email,
      kind: "digest",
      status: "skipped",
      listingIds: [],
    });
    return 0;
  }

  const zone = zoneLabel(sub);
  const { unsubscribeUrl, preferencesUrl } = links(sub);
  const { subject, html } = alertDigestEmail({
    zoneLabel: zone,
    listings,
    unsubscribeUrl,
    preferencesUrl,
    frequency: sub.frequency,
  });

  const result = await sendResendEmail({
    to: sub.email,
    subject,
    html,
    tags: [{ name: "kind", value: "alert-digest" }, { name: "frequency", value: String(sub.frequency) }],
  });

  if (!result.ok) {
    await logDelivery(admin, {
      subscriptionId: sub.id,
      email: sub.email,
      kind: "digest",
      status: "failed",
      batch: opts.batch ?? null,
      error: `${result.status} ${result.body}`.slice(0, 500),
    });
    return 0;
  }

  await admin
    .from("alert_subscriptions")
    .update({
      last_sent_at: new Date().toISOString(),
      last_listing_ids: [...(sub.last_listing_ids ?? []), ...listings.map((l) => l.id)].slice(-60),
    })
    .eq("id", sub.id);

  await logDelivery(admin, {
    subscriptionId: sub.id,
    email: sub.email,
    kind: "digest",
    status: "sent",
    listingIds: listings.map((l) => l.id),
    batch: opts.batch ?? null,
  });
  return 1;
}

export async function sendAlertWelcome(sub: AlertSubscription) {
  const admin = createAdminClient();
  const { unsubscribeUrl } = links(sub);
  const { subject, html } = alertWelcomeEmail({
    zoneLabel: zoneLabel(sub),
    frequency: String(sub.frequency),
    unsubscribeUrl,
  });
  const result = await sendResendEmail({
    to: sub.email,
    subject,
    html,
    tags: [{ name: "kind", value: "alert-welcome" }],
  });
  await logDelivery(admin, {
    subscriptionId: sub.id,
    email: sub.email,
    kind: "welcome",
    status: result.ok ? "sent" : "failed",
    error: result.ok ? null : `${result.status} ${result.body}`.slice(0, 500),
  });
  return result.ok;
}

export async function fetchActiveSubscriptions(frequencies: string[]) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("alert_subscriptions")
    .select("*")
    .eq("paused", false)
    .in("frequency", frequencies);
  if (error) throw new Error(error.message);
  return (data ?? []) as AlertSubscription[];
}
