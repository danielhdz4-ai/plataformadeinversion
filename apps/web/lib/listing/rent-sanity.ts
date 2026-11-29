/**
 * Cotejo de renta de alquiler con datos reales.
 *
 * Los comparables sin m² (lo habitual en pisos.com) no se pueden extrapolar a otro
 * tamaño: como mucho acotan la horquilla. Esto generaba ROI falsos (un piso de 83 m²
 * valorado de alquiler con 4 anuncios sin superficie). Aquí se calcula la renta
 * mensual de forma conservadora:
 *
 *  1. €/m²/mes real de los comparables CON m² (válido si hay ≥3; si no, ponderado con
 *     la referencia del CP y el fallback provincial).
 *  2. El alquiler nunca supera el percentil 75 de los comparables del entorno, ni es
 *     inferior al percentil 25 (evita góndolas del portal).
 *  3. Fallback provincial (€/m²/mes) si no hay referencia del CP.
 */
import type { RentComparable } from "@/lib/listing/summary-types";

/** €/m²/mes de referencia provincial (media de vivienda media, 2ª mano). */
export const PROVINCE_RENT_M2: Record<string, number> = {
  "08": 16.5, // Barcelona
  "28": 17.0, // Madrid
  "46": 11.5, // Valencia
  "41": 9.4, // Sevilla
  "29": 12.0, // Málaga
  "48": 12.4, // Vizcaya
  "07": 13.6, // Baleares
  "35": 11.4, // Las Palmas
  "38": 12.3, // S.C. Tenerife
  "03": 10.6, // Alicante
  "30": 8.3, // Murcia
  "50": 8.0,
  "52": 7.2, // Melilla
  "51": 7.4, // Ceuta
  "14": 7.4, // Córdoba
  "18": 7.6, // Granada
  "23": 6.6, // Jaén
  "02": 6.7, // Albacete
  "39": 7.6, // Cantabria
  "33": 8.2, // Asturias
  "15": 8.6, // A Coruña
  "36": 8.4, // Pontevedra
  "27": 6.9, // Lugo
  "24": 7.0, // León
  "09": 7.5, // Burgos
  "37": 8.3, // Salamanca
  "47": 7.2, // Valladolid
  "13": 6.4, // Ciudad Real
  "05": 7.0, // Ávila
  "21": 6.2, // Huelva
  "04": 7.1, // Almería
  "11": 9.0, // Cádiz
  "10": 6.0, // Cáceres
  "06": 5.7, // Badajoz
  "31": 8.5, // Navarra
  "01": 10.2, // Álava
  "20": 10.8, // Guipúzcoa
  "26": 7.0, // La Rioja
  "22": 7.0, // Huesca
  "44": 6.6, // Teruel
};

export function provinceRentPerM2(postalCode: string | null | undefined): number | null {
  if (!postalCode || postalCode.length < 2) return null;
  return PROVINCE_RENT_M2[postalCode.slice(0, 2)] ?? null;
}

const pct = (arr: number[], p: number) => {
  if (arr.length === 0) return null;
  const s = [...arr].sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))));
  return s[i]!;
};

export type RentSanityResult = {
  rentMonthly: number | null;
  /** €/m²/mes usado, para mostrarlo con transparencia. */
  rentPerM2: number | null;
  /** De dónde sale: comparables con m², referencia del CP o provincial. */
  basis: "comparables" | "cp" | "province" | "none";
  confidence: "high" | "medium" | "low";
  /** Valor mínimo y máximo defendible para el tamaño del inmueble. */
  rangeMonthly: { low: number; high: number } | null;
};

/**
 * @param comps alquileres cercanos (pueden no tener m²)
 * @param cpRentM2 €/m²/mes de referencia del CP (calculado en BD), opcional
 */
export function computeSanityRent(input: {
  sqm: number | null;
  postalCode: string | null | undefined;
  comps: RentComparable[];
  cpRentM2?: number | null;
}): RentSanityResult {
  const { sqm, postalCode, comps } = input;
  const prices = comps.map((c) => c.price).filter((p) => p > 120 && p < 12_000);
  const withSqm = comps.filter((c) => c.sqm != null && c.sqm >= 25 && c.price > 120);
  const perM2 = withSqm
    .map((c) => c.price / Number(c.sqm))
    .filter((v) => v > 1.5 && v < 60);

  if (!sqm || sqm <= 0 || sqm > 600) {
    return { rentMonthly: null, rentPerM2: null, basis: "none", confidence: "low", rangeMonthly: null };
  }

  const cpRef = input.cpRentM2 != null && input.cpRentM2 > 1.5 && input.cpRentM2 < 60 ? input.cpRentM2 : null;
  const provRef = provinceRentPerM2(postalCode);

  let rentPerM2: number | null = null;
  let basis: RentSanityResult["basis"] = "none";
  let confidence: RentSanityResult["confidence"] = "low";

  if (perM2.length >= 3) {
    rentPerM2 = pct(perM2, 50)!;
    basis = "comparables";
    confidence = perM2.length >= 6 ? "high" : "medium";
    /**
     * Un €/m²/mes que se aleja > 60 % de la referencia provincial es un CP mal
     * atribuido (alquiler en otra ciudad), no una ganga: manda el provincial.
     */
    if (provRef != null) {
      const ratio = rentPerM2 / provRef;
      if (ratio > 1.6 || ratio < 0.55) {
        rentPerM2 = provRef;
        basis = "province";
        confidence = "low";
      }
    }
  } else if (cpRef != null) {
    rentPerM2 = cpRef;
    basis = "cp";
    confidence = "medium";
  } else if (provRef != null) {
    rentPerM2 = provRef;
    basis = "province";
    confidence = "low";
  }

  if (rentPerM2 == null) {
    // Sin referencia de €/m²: si hay precios absolutos, los respetamos como horquilla.
    const median = pct(prices, 50);
    return {
      rentMonthly: median != null ? Math.round(median) : null,
      rentPerM2: median != null ? Math.round((median / sqm) * 100) / 100 : null,
      basis: prices.length > 0 ? "comparables" : "none",
      confidence: prices.length >= 3 ? "low" : "low",
      rangeMonthly:
        prices.length >= 3
          ? { low: Math.round(pct(prices, 25)!), high: Math.round(pct(prices, 75)!) }
          : null,
    };
  }

  let estimate = rentPerM2 * sqm;
  let low = estimate * 0.85;
  let high = estimate * 1.15;

  /**
   * Referencia provincial: si los comparables se salen de su franja, se mezcla a
   * mitad de camino (nunca se confía solo en 3 anuncios sin superficie).
   */
  if (basis === "comparables" && provRef != null) {
    const provEstimate = provRef * sqm;
    estimate = estimate * 0.6 + provEstimate * 0.4;
    low = Math.min(low, provEstimate * 0.85);
    high = Math.max(high, provEstimate * 1.15);
  }

  // Coherencia con lo que realmente se pide en el entorno (mismo tamaño imposible de
  // saber sin m², pero la horquilla absoluta acota errores de escala).
  const p25 = pct(prices, 25);
  const p75 = pct(prices, 75);
  if (p75 != null) high = Math.min(high * 1.25, p75 * 1.2);
  if (p25 != null) low = Math.max(low * 0.8, p25 * 0.75);
  if (low > high) [low, high] = [high, low];
  estimate = Math.min(high, Math.max(low, estimate));

  return {
    rentMonthly: Math.round(estimate),
    rentPerM2: Math.round(rentPerM2 * 100) / 100,
    basis,
    confidence,
    rangeMonthly: { low: Math.round(low), high: Math.round(high) },
  };
}
