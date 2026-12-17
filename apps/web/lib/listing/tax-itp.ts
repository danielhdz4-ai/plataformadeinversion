import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_ITP_PCT as ITP_FALLBACK_PCT, ITP_BY_CCAA } from "@/lib/marketing/itp";

const DEFAULT_ITP_PCT = ITP_FALLBACK_PCT;
const cache = new Map<string, number>();

const ITP_ALIASES: Record<string, string> = {
  "c. valenciana": "Comunitat Valenciana",
  "comunidad valenciana": "Comunitat Valenciana",
  valencia: "Comunitat Valenciana",
  "castilla la mancha": "Castilla-La Mancha",
  "castilla leon": "Castilla y León",
  baleares: "Illes Balears",
  "islas baleares": "Illes Balears",
  murcia: "Región de Murcia",
  asturias: "Principado de Asturias",
  navarra: "Comunidad Foral de Navarra",
  madrid: "Comunidad de Madrid",
  "pais vasco": "País Vasco",
  euskadi: "País Vasco",
};

const ITP_BY_NAME = new Map(ITP_BY_CCAA.map((r) => [r.ccaa.toLowerCase(), r.pct]));

/** ITP orientativo local (fallback) si no hay fila en tax_rules. */
export function fallbackItpPctForCcaa(ccaa: string | null | undefined): number {
  const raw = ccaa?.trim().toLowerCase().replace(/\s+/g, " ");
  if (!raw) return DEFAULT_ITP_PCT;
  const mapped = ITP_ALIASES[raw] ?? ccaa!.trim();
  return ITP_BY_NAME.get(mapped.toLowerCase()) ?? DEFAULT_ITP_PCT;
}

export async function fetchItpPctForCcaa(
  supabase: SupabaseClient,
  ccaa: string | null | undefined
): Promise<number> {
  if (!ccaa?.trim()) return DEFAULT_ITP_PCT;
  const key = ccaa.trim();
  const hit = cache.get(key);
  if (hit != null) return hit;
  const { data } = await supabase.from("tax_rules").select("itp_pct").eq("ccaa", key).maybeSingle();
  const pct = data?.itp_pct != null ? Number(data.itp_pct) : fallbackItpPctForCcaa(key);
  cache.set(key, pct);
  return pct;
}

export { DEFAULT_ITP_PCT };
