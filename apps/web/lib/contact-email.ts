/** Buzón único para contacto público, leads y alertas operativas. */
export const CONTACT_EMAIL = "info@radarinversion.com";

/** Visible en UI (footer, legal, mailto). */
export function publicContactEmail(): string {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || CONTACT_EMAIL;
}

/** Destino de leads y notificaciones internas (servidor). */
export function opsContactEmail(): string {
  return (
    process.env.CONTACT_TO_EMAIL?.trim() ||
    process.env.OPS_ALERT_EMAIL?.trim() ||
    publicContactEmail()
  );
}