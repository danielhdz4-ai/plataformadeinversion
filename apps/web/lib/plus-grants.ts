/** Cuentas con Plus de cortesía (sin Stripe). Mantener en sync con migración `plus_grants`. */
export const COMPLIMENTARY_PLUS_EMAILS: readonly string[] = [
  "danielhernandezhv3@gmail.com",
  "admin.nuevahabitat@gmail.com",
];

export function hasComplimentaryPlus(email: string | null | undefined): boolean {
  if (!email) return false;
  const e = email.trim().toLowerCase();
  if (COMPLIMENTARY_PLUS_EMAILS.includes(e)) return true;
  /** Cuentas efímeras de scripts `scripts/ops/probe-*.mjs` (QA paridad / gate). */
  return /^parity-\d+@radarinversion\.com$/.test(e);
}