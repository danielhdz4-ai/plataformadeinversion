/** Etiquetas legibles para filas de `official_market_stats` en ficha. */
const SOURCE_LABEL: Record<string, string> = {
  "mivau-vdp006": "MIVAU — valor tasado vivienda (€/m²)",
  "mivau-vdp003": "MIVAU — transacciones vivienda",
  "mivau-vdp004": "MIVAU — suelo urbano (€/m²)",
  "ine-vte-39364": "INE — presión vivienda turística",
  "ine-irav-72975": "INE — índice alquiler (IRAV)",
  "registradores-compraventa": "Registradores — compraventa residencial",
  "mivau-serpavi-vdp001": "SERPAVI — alquiler declarado (municipio)",
};

export function officialSourceLabel(source: string): string {
  return SOURCE_LABEL[source] ?? source;
}

/** IMPORTE_TRANSACCIONES_EUR viene en euros; filas legacy guardaron el importe sin dividir. */
export function mivauTransactionVolumeMillionsEur(transactionValue: number): number | null {
  const v = Number(transactionValue);
  if (!Number.isFinite(v) || v <= 0) return null;
  if (v > 50_000) return v / 1_000_000;
  return v;
}

/** INE publica índices con base 100; >50 y <200 se interpreta como índice, no como % directo. */
export function ineIndexToYoYPctLabel(value: number): string {
  const v = Number(value);
  if (!Number.isFinite(v)) return "—";
  if (v > 50 && v < 200) {
    const delta = v - 100;
    const sign = delta > 0 ? "+" : "";
    return `${sign}${delta.toFixed(1)} % interanual`;
  }
  return `${v.toFixed(1)} % interanual`;
}

export function formatOfficialMetricValue(source: string, metrics: Record<string, unknown>): string {
  const m2 = metrics.price_m2_eur ?? metrics.priceIndexLibre;
  if (m2 != null && typeof m2 === "number") {
    return `${Math.round(m2).toLocaleString("es-ES")} €/m²`;
  }
  if (metrics.urban_land_price_m2_eur != null) {
    return `${Math.round(Number(metrics.urban_land_price_m2_eur)).toLocaleString("es-ES")} €/m² suelo`;
  }
  if (metrics.transactions != null && metrics.transaction_value_eur_m != null) {
    const volM = mivauTransactionVolumeMillionsEur(Number(metrics.transaction_value_eur_m));
    if (volM != null && volM > 0) {
      return `${Number(metrics.transactions).toLocaleString("es-ES")} op. · ${volM.toLocaleString("es-ES", { maximumFractionDigits: 1 })} M€`;
    }
    return `${Number(metrics.transactions).toLocaleString("es-ES")} operaciones`;
  }
  if (metrics.transactions != null) {
    return `${Number(metrics.transactions).toLocaleString("es-ES")} operaciones`;
  }
  if (metrics.tourist_homes_index != null) {
    return ineIndexToYoYPctLabel(Number(metrics.tourist_homes_index));
  }
  if (metrics.rent_index_yoy_pct != null) {
    return ineIndexToYoYPctLabel(Number(metrics.rent_index_yoy_pct));
  }
  return "—";
}