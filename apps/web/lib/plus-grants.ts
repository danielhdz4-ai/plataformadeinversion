/** Cuentas con Plus de cortesía (sin Stripe). Mantener en sync con migración `plus_grants`. */
export const COMPLIMENTARY_PLUS_EMAILS: readonly string[] = [
  "danielhernandezhv3@gmail.com",
  "admin.nuevahabitat@gmail.com",
];

export function hasComplimentaryPlus(email: string | null | undefined): boolean {
  return !!email && COMPLIMENTARY_PLUS_EMAILS.includes(email.trim().toLowerCase());
}