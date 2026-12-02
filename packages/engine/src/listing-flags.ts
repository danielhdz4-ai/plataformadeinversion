/**
 * Flags de riesgo desde texto del anuncio (F4). Sin IA.
 */
const RULES: { flag: string; re: RegExp }[] = [
  { flag: "ocupado", re: /ocupad[oa]|inquilino|inquilina/i },
  { flag: "subasta", re: /subasta|remate|desahuci/i },
  { flag: "reservado", re: /reservad[oa]|vendid[oa]/i },
  { flag: "nuda_propiedad", re: /nuda propiedad|usufructo/i },
  { flag: "proindiviso", re: /proindivis|parcial/i },
  { flag: "sin_cedula", re: /sin c[eé]dula|ilegal/i },
  { flag: "ruina", re: /ruina|derrib|demoler/i },
];

export function flagsFromListingText(title: string | null, description?: string | null): string[] {
  const t = `${title ?? ""} ${description ?? ""}`;
  if (!t.trim()) return [];
  return RULES.filter((r) => r.re.test(t)).map((r) => r.flag);
}