import type { ScanOperation } from "@/lib/investment/operations";

/** Modos con motor real en API (flip/sublease quedan fuera hasta implementación). */
export const SCAN_API_OPERATIONS = ["buy", "buy_to_rent", "buy_to_rent_rooms"] as const;

export type ScanApiOperation = (typeof SCAN_API_OPERATIONS)[number];

const API_SET = new Set<string>(SCAN_API_OPERATIONS);

export function isScanOperationAllowedForApi(operation: string): operation is ScanApiOperation {
  return API_SET.has(operation);
}

export function rejectScanOperationMessage(operation: string): string {
  return `El modo «${operation}» no está disponible todavía. Usa comprar, comprar para alquilar o habitaciones.`;
}

export function assertScanOperationAllowed(
  operation: string
): { ok: true } | { ok: false; message: string } {
  if (isScanOperationAllowedForApi(operation)) return { ok: true };
  return { ok: false, message: rejectScanOperationMessage(operation) };
}

export function isUnsupportedScanOperation(operation: ScanOperation): boolean {
  return !isScanOperationAllowedForApi(operation);
}