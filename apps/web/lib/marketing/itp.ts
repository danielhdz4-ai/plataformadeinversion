/**
 * Tipo general de ITP (transmisión de vivienda de segunda mano) por comunidad
 * autónoma. Valores orientativos: algunas comunidades aplican tipos reducidos
 * o tramos según precio y perfil del comprador. Verificar en la norma vigente
 * o con un asesor antes de decidir.
 */
export type ItpRow = { ccaa: string; slug: string; pct: number; note?: string };

export const ITP_BY_CCAA: ItpRow[] = [
  { ccaa: "Andalucía", slug: "andalucia", pct: 7 },
  { ccaa: "Aragón", slug: "aragon", pct: 8 },
  { ccaa: "Principado de Asturias", slug: "asturias", pct: 8 },
  { ccaa: "Illes Balears", slug: "baleares", pct: 8, note: "Tipo escalonado según valor (8 % a 13 %)." },
  { ccaa: "Canarias", slug: "canarias", pct: 6.5 },
  { ccaa: "Cantabria", slug: "cantabria", pct: 10 },
  { ccaa: "Castilla-La Mancha", slug: "castilla-la-mancha", pct: 9 },
  { ccaa: "Castilla y León", slug: "castilla-y-leon", pct: 8 },
  { ccaa: "Cataluña", slug: "cataluna", pct: 10 },
  { ccaa: "Comunitat Valenciana", slug: "comunitat-valenciana", pct: 10 },
  { ccaa: "Extremadura", slug: "extremadura", pct: 8 },
  { ccaa: "Galicia", slug: "galicia", pct: 9 },
  { ccaa: "Comunidad de Madrid", slug: "madrid", pct: 6 },
  { ccaa: "Región de Murcia", slug: "murcia", pct: 8 },
  { ccaa: "Comunidad Foral de Navarra", slug: "navarra", pct: 6 },
  { ccaa: "País Vasco", slug: "pais-vasco", pct: 4 },
  { ccaa: "La Rioja", slug: "la-rioja", pct: 7 },
  { ccaa: "Ceuta", slug: "ceuta", pct: 4, note: "Tipo general orientativo (bonificaciones variables)." },
  { ccaa: "Melilla", slug: "melilla", pct: 4, note: "Tipo general orientativo (bonificaciones variables)." },
];

/** Tipo medio usado cuando no se conoce la comunidad (alineado con `computeDealNumbers`). */
export const DEFAULT_ITP_PCT = 8;

/** Notaría + registro + gestoría (estimación: 1 % + 300 €), igual que la plataforma. */
export function closingCosts(price: number): number {
  return price * 0.01 + 300;
}
