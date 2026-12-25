import type { MunicipioStats } from "@/lib/seo/programmatic/page-data";
import type { ProgrammaticPageKind } from "@/lib/seo/programmatic/registry";

function fmtEur(n: number | null): string | null {
  if (n == null || !Number.isFinite(n)) return null;
  return `${Math.round(n).toLocaleString("es-ES")} €`;
}

function fmtPct(n: number | null): string | null {
  if (n == null || !Number.isFinite(n)) return null;
  return `${n.toLocaleString("es-ES", { maximumFractionDigits: 1 })} %`;
}

export function buildProgrammaticIntro(opts: {
  kind: ProgrammaticPageKind;
  municipioName: string;
  provinceName: string;
  stats: MunicipioStats;
  priceMax?: number;
}): string[] {
  const paras: string[] = [];
  const { stats, municipioName, provinceName, kind, priceMax } = opts;
  const n = stats.verifiedCount;
  const discount = fmtPct(stats.avgDiscountPct);
  const roi = fmtPct(stats.avgRoiNet);
  const price = fmtEur(stats.avgPrice);
  const eurM2 = stats.avgSqmPrice != null ? `${Math.round(stats.avgSqmPrice).toLocaleString("es-ES")} €/m²` : null;

  if (kind === "oportunidades-municipio") {
    paras.push(
      `En ${municipioName} (${provinceName}) el radar tiene hoy ${n} oportunidades verificadas en vitrina: anuncios con descuento contrastado, renta estimada y score del motor v2, no un volcado bruto de portales.`
    );
    if (discount && roi) {
      paras.push(
        `La muestra activa promedia un descuento del ${discount} frente a la valoración de referencia y un ROI neto cercano al ${roi} sobre coste total (ITP y gastos de compra incluidos en el cálculo de la ficha).`
      );
    }
    if (price && eurM2) {
      paras.push(
        `El ticket medio ronda ${price} (${eurM2}). Lo comparamos con la referencia notarial/estadística del entorno cuando hay muestra suficiente; si el dato es débil, el score lo refleja.`
      );
    }
    if (stats.bankSharePct != null && stats.portalSharePct != null) {
      paras.push(
        `La mezcla actual: aproximadamente ${stats.bankSharePct} % procede de servicers o banca y ${stats.portalSharePct} % de portales generalistas, siempre filtrados por confianza ≥ B y foto verificable.`
      );
    }
    return paras;
  }

  if (kind === "pisos-banco-municipio") {
    paras.push(
      `Esta vista recoge solo activos de Hipoges, Solvia, Altamira y Servihabitat en ${municipioName}: ${n} inmuebles verificados con el mismo motor de valoración que el resto del radar.`
    );
    if (discount) {
      paras.push(
        `El descuento medio frente a referencia en esta selección es del ${discount}. Los servicers rotan stock con rapidez; las fichas muestran antigüedad del anuncio para priorizar frescura.`
      );
    }
    return paras;
  }

  if (kind === "pisos-rentables-municipio") {
    paras.push(
      `Filtramos ${municipioName} por rentabilidad neta ≥ 5 % y descartamos rentas fuera de rango (> 7,8 % bruto sospechoso o renta con pocos comparables). Quedan ${n} inmuebles con dato trazable.`
    );
    if (roi) {
      paras.push(
        `El ROI neto medio de la muestra visible se sitúa en ${roi}, calculado sobre coste total de compra (precio + impuestos + notaría estimada) y renta neta anual (18 % de gastos operativos).`
      );
    }
    return paras;
  }

  if (kind === "pisos-baratos-precio" && priceMax) {
    paras.push(
      `Listado de oportunidades en ${municipioName} por debajo de ${priceMax.toLocaleString("es-ES")} €: ${n} verificadas que cumplen umbral de precio sin relajar reglas de descuento ni confianza de datos.`
    );
    if (price && discount) {
      paras.push(
        `Dentro de este tramo el precio medio es ${price} con descuento medio del ${discount}; útil para primeras operaciones o diversificar ticket sin salir de la provincia de ${provinceName}.`
      );
    }
    return paras;
  }

  return paras;
}

export function buildProgrammaticFaq(opts: {
  kind: ProgrammaticPageKind;
  municipioName: string;
  provinceName: string;
  stats: MunicipioStats;
  priceMax?: number;
}): { q: string; a: string }[] {
  const { municipioName, provinceName, stats, kind, priceMax } = opts;
  const base = [
    {
      q: `¿De dónde salen los números de ${municipioName}?`,
      a: "Del escaparate feed_showcase: mismas filas que la app de Oportunidades, con motor v2 verificado y confianza A o B. No mezclamos anuncios sin valoración ni fotos dudosas.",
    },
    {
      q: "¿Puedo ver el anuncio original?",
      a: "Las cinco primeras fichas están abiertas; el resto requiere suscripción. Las fotos se sirven por proxy sin hotlink directo al portal.",
    },
  ];

  if (kind === "pisos-rentables-municipio") {
    base.push({
      q: "¿Por qué hay tope de rentabilidad?",
      a: "Descartamos ROI bruto > 7,8 % con pocos comparables: suele ser heurística de renta, no mercado real. Preferimos subestimar a inflar el chollo.",
    });
  }
  if (kind === "pisos-baratos-precio" && priceMax) {
    base.push({
      q: `¿Qué incluye «menos de ${priceMax.toLocaleString("es-ES")} €»?`,
      a: "Precio de anuncio en el radar, antes de impuestos y reforma. Comprueba ITP y obra en la ficha y en la calculadora de la plataforma.",
    });
  }
  base.push({
    q: `¿Cubre todo ${provinceName}?`,
    a: `Esta página es local a ${municipioName}. Si amplias radio, usa el escáner por polígono o el hub provincial de ${provinceName}.`,
  });
  return base.slice(0, 5);
}