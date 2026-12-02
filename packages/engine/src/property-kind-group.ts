/** Agrupa tipologías para comparables (mismo uso residencial). */
export function propertyKindGroup(kind: string | null | undefined): string {
  const k = (kind ?? "").toLowerCase().trim();
  if (!k) return "unknown";
  if (/chalet|casa|adosad|pareado|villa|unifamiliar/.test(k)) return "house";
  if (/ático|atico|duplex|dúplex|penthouse/.test(k)) return "apartment_premium";
  if (/piso|apartamento|estudio|bajo|entresuelo/.test(k)) return "apartment";
  return "other";
}

export function kindsCompatible(a: string | null, b: string | null): boolean {
  const ga = propertyKindGroup(a);
  const gb = propertyKindGroup(b);
  if (ga === "unknown" || gb === "unknown") return true;
  if (ga === "other" || gb === "other") return ga === gb;
  return ga === gb;
}