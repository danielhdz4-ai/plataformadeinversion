/** Normaliza texto de búsqueda (acentos, espacios, guiones). */
export function normalizePlaceQuery(q: string): string {
  return q
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[''`´]/g, "")
    .replace(/\s+/g, " ")
    .replace(/-/g, " ");
}

export function tokenizePlaceQuery(q: string): string[] {
  return normalizePlaceQuery(q)
    .split(/[\s,]+/)
    .filter((t) => t.length >= 2);
}