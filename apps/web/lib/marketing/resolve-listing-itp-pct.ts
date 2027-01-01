import { fallbackItpPctForCcaa } from "@/lib/listing/tax-itp";
import { DEFAULT_ITP_PCT } from "@/lib/marketing/itp";
import { ccaaFromPostalCode } from "@/lib/spain/ccaa-from-postal";

/** ITP orientativo para marketing y tarjetas sin `summary` (misma tabla que la calculadora). */
export function itpPctFromPostalCode(postalCode: string | null | undefined): number {
  const ccaa = ccaaFromPostalCode(postalCode);
  if (!ccaa) return DEFAULT_ITP_PCT;
  return fallbackItpPctForCcaa(ccaa);
}