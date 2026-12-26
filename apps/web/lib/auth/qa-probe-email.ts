import { isAdminEmail } from "@/lib/admin";

const KEEP_AT_RADAR_DOMAIN = new Set(
  [
    "info@radarinversion.com",
    "map-warm@radarinversion.com",
    "alertas@radarinversion.com",
    "admin@radarinversion.com",
  ].map((e) => e.toLowerCase())
);

/** Cuentas de scripts QA / probes — no son clientes reales. */
export function isQaAuthEmail(email: string | null | undefined): boolean {
  const e = (email ?? "").trim().toLowerCase();
  if (!e || isAdminEmail(e)) return false;
  if (e.endsWith("@radarinversion.com")) {
    return !KEEP_AT_RADAR_DOMAIN.has(e);
  }
  const local = e.split("@")[0] ?? "";
  return /^(cursor-qa|smoke\+|beta-gate-|beta-\d)/i.test(local);
}

export function isRealClientAuthEmail(email: string | null | undefined): boolean {
  const e = (email ?? "").trim().toLowerCase();
  if (!e || isQaAuthEmail(e) || isAdminEmail(e)) return false;
  return true;
}