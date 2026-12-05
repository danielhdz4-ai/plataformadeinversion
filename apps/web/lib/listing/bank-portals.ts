export const BANK_SERVICER_PORTALS = ["hipoges", "solvia", "altamira", "servihabitat"] as const;

export function isBankServicerPortal(sourcePortal: string | null | undefined): boolean {
  if (!sourcePortal) return false;
  return (BANK_SERVICER_PORTALS as readonly string[]).includes(sourcePortal.toLowerCase());
}