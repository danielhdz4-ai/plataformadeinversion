export type GuideSection = { h: string; p?: string[]; ul?: string[]; image?: string };

export type GuideFaq = { q: string; a: string };

export type Guide = {
  category: string;
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  sections: GuideSection[];
  related: string[];
  /** Fecha ISO para listados del blog y schema.org. */
  publishedAt?: string;
  /** Imagen de cabecera (URL absoluta o ruta pública). */
  coverImage?: string;
  faq?: GuideFaq[];
};

export const GUIDE_CATEGORIES: Record<string, { name: string; description: string }> = {
  rentabilidad: {
    name: "Rentabilidad",
    description: "Cómo medir lo que rinde de verdad una inversión inmobiliaria: ROI, cash flow y rentabilidad neta.",
  },
  fiscalidad: {
    name: "Fiscalidad",
    description: "Impuestos al comprar y alquilar una vivienda en España, explicados con ejemplos.",
  },
  compra: {
    name: "Compra",
    description: "Valorar, revisar y negociar antes de firmar la compra de un inmueble.",
  },
  alquiler: {
    name: "Alquiler",
    description: "Estrategias de alquiler y cómo afectan a la rentabilidad.",
  },
  financiacion: {
    name: "Financiación",
    description: "Hipotecas y apalancamiento para invertir en vivienda.",
  },
  legal: {
    name: "Legal",
    description: "Riesgos, ocupación y situaciones especiales antes de comprar.",
  },
  subastas: {
    name: "Subastas",
    description: "Judiciales, notariales y otras vías de adquisición con descuento.",
  },
};

export const GUIDES: Guide[] = [
  {
    category: "rentabilidad",
    slug: "que-es-el-roi-inmobiliario",
    title: "Qué es el ROI inmobiliario y cómo calcularlo",
    seoTitle: "Qué es el ROI inmobiliario y cómo calcularlo",
    description:
      "El ROI inmobiliario mide cuánto rinde el dinero que inviertes en un piso. Fórmula, ejemplo con números y errores habituales.",
    intro:
      "El ROI (retorno sobre la inversión) responde a una pregunta sencilla: por cada euro que pones, ¿cuántos recuperas al año? Es la métrica base para comparar pisos entre sí.",
    sections: [
      {
        h: "La fórmula",
        p: [
          "ROI = beneficio anual ÷ capital invertido. En alquiler, el beneficio anual es la renta menos los gastos y, si hay hipoteca, menos la cuota. El capital invertido incluye el precio (o la entrada), el impuesto de compra y los gastos de cierre.",
        ],
      },
      {
        h: "Ejemplo con números",
        p: [
          "Un piso de 100.000 € que se alquila por 600 € al mes genera 7.200 € al año. Si reservas un 18 % para gastos, quedan 5.904 €. Con un impuesto del 8 % y 1.300 € de gastos de cierre, el capital invertido es 109.300 €. El ROI neto es 5,4 %.",
        ],
      },
      {
        h: "Errores habituales",
        ul: [
          "Usar solo el precio y olvidar impuestos y gastos de cierre.",
          "Suponer ocupación del 100 % todo el año.",
          "Comparar rentabilidad bruta de un piso con neta de otro.",
          "Ignorar el coste de la reforma necesaria.",
        ],
      },
      {
        h: "Cómo lo calcula Radar Inversión",
        p: [
          "Cada oportunidad muestra el ROI neto con la misma fórmula: renta estimada anual menos una provisión del 18 % de gastos, dividida entre precio, ITP y gastos de cierre. Puedes comprobarlo con la calculadora gratuita.",
        ],
      },
    ],
    related: ["rentabilidad-bruta-vs-neta", "cash-flow-inmobiliario", "hipoteca-para-invertir"],
  },
  {
    category: "rentabilidad",
    slug: "rentabilidad-bruta-vs-neta",
    title: "Rentabilidad bruta vs neta: cuál debes mirar",
    seoTitle: "Rentabilidad bruta vs neta en inmuebles: diferencias",
    description:
      "Diferencia entre rentabilidad bruta y neta de un piso en alquiler, con ejemplo numérico y qué gastos conviene restar.",
    intro:
      "Los anuncios y los portales suelen enseñar la rentabilidad bruta porque es la más alta. La que determina tu resultado es la neta.",
    sections: [
      {
        h: "Rentabilidad bruta",
        p: [
          "Rentabilidad bruta = renta anual ÷ precio de compra. Es rápida de calcular y útil para filtrar, pero no descuenta nada.",
        ],
      },
      {
        h: "Rentabilidad neta",
        p: [
          "La neta resta los gastos reales del propietario y suma al denominador los costes de compra. Por eso siempre sale inferior a la bruta.",
        ],
        ul: [
          "IBI y comunidad de propietarios.",
          "Seguro del hogar o de impago.",
          "Mantenimiento y reparaciones.",
          "Periodos vacíos entre inquilinos.",
          "ITP o IVA, notaría, registro y gestoría al comprar.",
        ],
      },
      {
        h: "Un ejemplo",
        p: [
          "Piso de 100.000 € alquilado a 600 €/mes: la bruta es 7,2 %. Tras gastos del 18 % y costes de compra cercanos al 9,3 %, la neta baja a unos 5,4 %. La diferencia es casi dos puntos.",
        ],
      },
      {
        h: "Qué mirar al decidir",
        p: [
          "Compara siempre neta con neta y con una provisión de gastos homogénea. En Radar Inversión todas las oportunidades usan la misma, para que la comparación sea justa.",
        ],
      },
    ],
    related: ["que-es-el-roi-inmobiliario", "cash-flow-inmobiliario", "checklist-antes-de-comprar"],
  },
  {
    category: "rentabilidad",
    slug: "cash-flow-inmobiliario",
    title: "Cash flow inmobiliario: qué es y cómo mejorarlo",
    seoTitle: "Cash flow inmobiliario: qué es y cómo calcularlo",
    description:
      "El cash flow es el dinero que te queda cada año tras gastos y cuota de hipoteca. Cómo calcularlo y qué palancas lo mejoran.",
    intro:
      "Un piso puede ser rentable sobre el papel y drenar tu cuenta cada mes. El cash flow te dice cuánto dinero entra o sale realmente.",
    sections: [
      {
        h: "Definición",
        p: [
          "Cash flow anual = renta cobrada − gastos del propietario − cuota anual de la hipoteca. Si es positivo, el inmueble se paga solo; si es negativo, lo financias tú cada mes.",
        ],
      },
      {
        h: "Palancas para mejorarlo",
        ul: [
          "Comprar con descuento real frente a su valoración.",
          "Reformar para subir la renta de forma sostenible.",
          "Revisar el tipo de interés y el plazo de la hipoteca.",
          "Reducir vacíos con buena gestión y precio ajustado al mercado.",
        ],
      },
      {
        h: "Cash flow y entrada",
        p: [
          "Aportar más entrada reduce la cuota y mejora el cash flow, pero ata más capital. Menos entrada eleva el rendimiento sobre el capital propio si el interés es bajo, a costa de más riesgo.",
        ],
      },
    ],
    related: ["que-es-el-roi-inmobiliario", "hipoteca-para-invertir", "rentabilidad-bruta-vs-neta"],
  },
  {
    category: "fiscalidad",
    slug: "itp-por-comunidad-autonoma",
    title: "ITP por comunidad autónoma: tipos y ejemplos",
    seoTitle: "ITP por comunidad autónoma: tipos y cómo calcularlo",
    description:
      "Qué es el Impuesto de Transmisiones Patrimoniales, cómo varía por comunidad autónoma y cómo afecta al coste de comprar una vivienda.",
    intro:
      "Al comprar una vivienda de segunda mano pagas el ITP, un impuesto que fija cada comunidad autónoma. Puede cambiar el coste total en miles de euros.",
    sections: [
      {
        h: "Qué es el ITP",
        p: [
          "El Impuesto de Transmisiones Patrimoniales grava la compra de vivienda usada. Se calcula como un porcentaje del valor del inmueble y lo paga el comprador. En vivienda nueva se aplican IVA y Actos Jurídicos Documentados.",
        ],
      },
      {
        h: "Por qué varía",
        p: [
          "Las comunidades autónomas tienen competencia para fijar el tipo. Los generales actuales van aproximadamente del 4 % al 10 %, y existen tipos reducidos para jóvenes, familias numerosas u otros colectivos, además de tramos según el valor. La tabla completa y una calculadora están en la herramienta de ITP.",
        ],
      },
      {
        h: "Efecto en la rentabilidad",
        p: [
          "El ITP se suma al capital invertido: en una comunidad del 10 %, un piso de 100.000 € exige 10.000 € más solo de impuesto. Por eso la rentabilidad neta de dos pisos idénticos puede diferir según dónde estén.",
        ],
      },
      {
        h: "Cómo comprobar el tipo vigente",
        p: [
          "Los tipos cambian con las leyes autonómicas. Antes de comprar, confirma el tipo y las bonificaciones aplicables en la web de la hacienda de tu comunidad o con un asesor fiscal.",
        ],
      },
    ],
    related: ["checklist-antes-de-comprar", "valoracion-notarial-vs-tasacion", "que-es-el-roi-inmobiliario"],
  },
  {
    category: "compra",
    slug: "valoracion-notarial-vs-tasacion",
    title: "Valoración notarial vs tasación: qué diferencia hay",
    seoTitle: "Valoración notarial vs tasación: diferencias y usos",
    description:
      "Diferencia entre el precio de venta escriturado (Notariado) y una tasación, y cuál usar para saber si un piso está caro o barato.",
    intro:
      "Para saber si un precio es razonable necesitas una referencia fiable. Los precios escriturados y las tasaciones miden cosas distintas.",
    sections: [
      {
        h: "Precios notariales",
        p: [
          "Son precios a los que realmente se han firmado compraventas en una zona. Reflejan lo que el mercado pagó y no lo que los vendedores pidieron, por eso son una buena base para detectar descuentos.",
        ],
      },
      {
        h: "Tasación",
        p: [
          "Una tasación es la opinión de un tasador homologado sobre un inmueble concreto. La exigen los bancos para conceder una hipoteca y tiene en cuenta el estado y las características del piso, pero responde a criterios de la entidad financiera.",
        ],
      },
      {
        h: "Cuándo usar cada una",
        ul: [
          "Para filtrar y comparar muchos anuncios: precios notariales por zona.",
          "Antes de firmar una hipoteca: tasación del banco.",
          "Para negociar un piso concreto: ambas, junto con el estado real del inmueble.",
        ],
      },
      {
        h: "Cómo lo usamos",
        p: [
          "El descuento de cada oportunidad compara el precio pedido con una valoración de referencia construida con datos oficiales. Es una guía para priorizar y no sustituye una tasación.",
        ],
      },
    ],
    related: ["checklist-antes-de-comprar", "itp-por-comunidad-autonoma", "comprar-piso-de-banco"],
  },
  {
    category: "compra",
    slug: "checklist-antes-de-comprar",
    title: "Checklist antes de comprar un piso para invertir",
    seoTitle: "Checklist antes de comprar un piso para invertir",
    description:
      "Lista de comprobaciones antes de comprar un inmueble de inversión: documentación, cargas, estado, coste total y renta realista.",
    intro:
      "Un buen descuento no sirve si el piso tiene cargas, problemas ocultos o una renta irreal. Esta lista reduce sorpresas.",
    sections: [
      {
        h: "Documentación y legal",
        ul: [
          "Nota simple del Registro de la Propiedad: titular y cargas.",
          "Certificado de deudas de la comunidad y recibos del IBI.",
          "Cédula de habitabilidad o licencia, si procede en tu comunidad.",
          "Certificado energético.",
        ],
      },
      {
        h: "Estado del inmueble",
        ul: [
          "Instalación eléctrica, fontanería y humedades.",
          "Estado de la comunidad: derramas aprobadas o previstas, ascensor, fachada.",
          "Coste realista de la reforma con presupuesto.",
        ],
      },
      {
        h: "Números",
        ul: [
          "Coste total: precio + impuesto + gastos de cierre + reforma.",
          "Renta realista contrastada con anuncios de alquiler de la zona.",
          "Provisión de gastos y de vacíos.",
          "Cash flow con y sin hipoteca.",
        ],
      },
      {
        h: "Negociación",
        p: [
          "Si encuentras defectos, cuantifícalos y pide la rebaja correspondiente. Un descuento se gana con datos: valoración de la zona, tiempo en venta y coste de arreglos.",
        ],
      },
    ],
    related: ["valoracion-notarial-vs-tasacion", "comprar-piso-de-banco", "itp-por-comunidad-autonoma"],
  },
  {
    category: "compra",
    slug: "comprar-piso-de-banco",
    title: "Comprar un piso de banco: ventajas y riesgos",
    seoTitle: "Comprar un piso de banco: ventajas y riesgos",
    description:
      "Qué hay que saber al comprar un inmueble de entidad financiera: precios, estado, cargas y por qué conviene revisar cada detalle.",
    intro:
      "Los inmuebles de entidades financieras suelen venderse por debajo del mercado. El descuento puede ser real, pero conviene entender qué se compra.",
    sections: [
      {
        h: "Ventajas",
        ul: [
          "Precios que suelen estar por debajo de la valoración de la zona.",
          "Vendedor profesionalizado y documentación habitualmente ordenada.",
          "Posibilidad de financiación ligada a la propia entidad.",
        ],
      },
      {
        h: "Riesgos",
        ul: [
          "Inmuebles ocupados o con problemas de posesión.",
          "Estado de conservación desconocido: no siempre se pueden visitar.",
          "Deudas de comunidad o IBI pendientes que pueden afectar al comprador.",
        ],
      },
      {
        h: "Cómo reducirlos",
        p: [
          "Pide nota simple, certificado de deudas y confirma por escrito la situación de ocupación. Si no puedes ver el interior, descuenta ese riesgo del precio que ofreces.",
        ],
      },
    ],
    related: ["checklist-antes-de-comprar", "valoracion-notarial-vs-tasacion", "hipoteca-para-invertir"],
  },
  {
    category: "alquiler",
    slug: "alquiler-por-habitaciones",
    title: "Alquiler por habitaciones: rentabilidad y cuándo compensa",
    seoTitle: "Alquiler por habitaciones: rentabilidad y riesgos",
    description:
      "Cuándo el alquiler por habitaciones rinde más que el alquiler completo, qué costes añade y qué comprobar antes de hacerlo.",
    intro:
      "Alquilar por habitaciones puede aumentar los ingresos de un mismo piso, a cambio de más gestión, más rotación y más desgaste.",
    sections: [
      {
        h: "Por qué puede rendir más",
        p: [
          "La suma de las habitaciones suele superar el alquiler de la vivienda completa, sobre todo en ciudades con mucha demanda de estudiantes y trabajadores.",
        ],
      },
      {
        h: "Costes y límites",
        ul: [
          "Suministros y wifi incluidos, normalmente a cargo del propietario.",
          "Mayor rotación y periodos vacíos parciales.",
          "Más tiempo de gestión o coste de un gestor.",
          "Normativa de la comunidad y estatutos del edificio.",
        ],
      },
      {
        h: "Cómo evaluarlo",
        p: [
          "Estima el precio por habitación con anuncios cercanos, resta todos los costes extra y compara con el alquiler completo. Radar Inversión incluye esta comparativa en el plan Plus.",
        ],
      },
    ],
    related: ["que-es-el-roi-inmobiliario", "cash-flow-inmobiliario", "checklist-antes-de-comprar"],
  },
  {
    category: "financiacion",
    slug: "hipoteca-para-invertir",
    title: "Hipoteca para invertir en vivienda: cómo afecta a tu ROI",
    seoTitle: "Hipoteca para invertir en vivienda: efecto en el ROI",
    description:
      "Cómo cambia la rentabilidad al financiar un piso de inversión: apalancamiento, tipo de interés, entrada y riesgos.",
    intro:
      "La hipoteca permite comprar con menos capital propio, pero añade una obligación fija. Si el interés supera la rentabilidad del inmueble, el apalancamiento resta.",
    sections: [
      {
        h: "El efecto apalancamiento",
        p: [
          "Si el inmueble rinde más que lo que cuesta el dinero, financiar mejora el rendimiento sobre tu capital. Si rinde menos, el apalancamiento lo empeora y el cash flow puede volverse negativo.",
        ],
      },
      {
        h: "Variables que importan",
        ul: [
          "Tipo de interés fijo o variable.",
          "Porcentaje de entrada exigido por el banco.",
          "Plazo: más años bajan la cuota, pero suben los intereses totales.",
          "Comisiones de apertura y vinculaciones.",
        ],
      },
      {
        h: "Prueba tus números",
        p: [
          "Con la calculadora gratuita puedes comparar el ROI con y sin hipoteca moviendo entrada e interés. Pruébalo con varios escenarios antes de pedir financiación.",
        ],
      },
      {
        h: "Riesgos",
        p: [
          "Una subida de tipos o un periodo sin inquilino pueden poner presión sobre tus finanzas. Deja un colchón de liquidez y no dependas del alquiler para pagar la cuota.",
        ],
      },
    ],
    related: ["cash-flow-inmobiliario", "que-es-el-roi-inmobiliario", "checklist-antes-de-comprar"],
  },
  {
    category: "legal",
    slug: "comprar-piso-ocupado",
    title: "Comprar un piso ocupado: riesgos, descuento y cómo recuperarlo",
    seoTitle: "Comprar piso ocupado en España: riesgos y estrategia",
    description:
      "Qué revisar antes de comprar una vivienda con ocupante, cómo valorar el descuento y el proceso real de recuperación.",
    intro:
      "Un piso ocupado puede ofrecer un precio por debajo del mercado, pero el riesgo legal y el tiempo de desalojo condicionan la rentabilidad. Hay que separar el precio del anuncio del valor real del activo.",
    sections: [
      {
        h: "Por qué salen más baratos",
        p: [
          "El comprador asume incertidumbre de tiempo, costes jurídicos y posible reforma. El descuento solo compensa si el caso es recuperable en un plazo razonable para tu plan de inversión.",
        ],
      },
      {
        h: "Qué comprobar antes de ofertar",
        ul: [
          "Tipo de ocupación (antiguo propietario, intrusión sin título).",
          "Estado del procedimiento judicial o posibilidad de acuerdo extrajudicial.",
          "Comunidad y suministros: deudas pendientes.",
          "Coste de abogado y procurador estimado.",
        ],
      },
      {
        h: "Cómo encaja en el radar",
        p: [
          "En Radar Inversión marcamos estas operaciones con señales de riesgo y rentabilidad ajustada al tiempo de vacancia. No sustituyen asesoramiento legal.",
        ],
      },
    ],
    related: ["comprar-piso-de-banco", "checklist-antes-de-comprar", "valoracion-notarial-vs-tasacion"],
  },
  {
    category: "subastas",
    slug: "tasacion-judicial-subasta",
    title: "Tasación judicial y valor de subasta: qué es y qué no dice",
    seoTitle: "Tasación judicial en subastas de vivienda",
    description:
      "Diferencias entre tasación de subasta, valor de mercado y precio de salida. Cómo interpretar los números sin sobrevalorar el descuento.",
    intro:
      "En una subasta judicial el precio de partida parte de una tasación del Juzgado, no del mercado de portales. Ese valor puede coincidir o no con lo que un inversor estaría dispuesto a pagar.",
    sections: [
      {
        h: "Tasación judicial vs mercado",
        p: [
          "La tasación judicial sirve al procedimiento de ejecución. El mercado se mueve con oferta reciente, rentas y estado del inmueble. Compara siempre con anuncios vivos en el mismo CP.",
        ],
      },
      {
        h: "Piezas del expediente",
        ul: [
          "Cargas y deudas que pueden permanecer tras la adjudicación.",
          "Posibles ocupaciones o usufructos.",
          "Plazos y cantidades del depósito previo.",
        ],
      },
    ],
    related: ["subastas-no-judiciales", "valoracion-notarial-vs-tasacion", "itp-por-comunidad-autonoma"],
  },
  {
    category: "subastas",
    slug: "subastas-no-judiciales",
    title: "Subastas no judiciales: notariales, de Hacienda y más",
    seoTitle: "Subastas no judiciales de inmuebles en España",
    description:
      "Vías de compra con precio de salida bajo: notariales, agregación de deuda pública y portales especializados.",
    intro:
      "No toda subasta pasa por el juzgado. Hay procedimientos administrativos y particulares con reglas distintas de pago, garantías y ocupación.",
    sections: [
      {
        h: "Tipos habituales",
        ul: [
          "Subastas notariales por herencia o ejecutoria.",
          "Enajenación de vivienda de entidades públicas.",
          "Venta directa de cartera de bancos (Solvia, Hipoges, etc.).",
        ],
      },
      {
        h: "Ventajas y fricciones",
        p: [
          "Suelen publicarse con plazos cortos y menos visitas. El trabajo del inversor es revisar estado, cargas y comparar ROI frente a una compra convencional en el mismo barrio.",
        ],
      },
    ],
    related: ["tasacion-judicial-subasta", "comprar-piso-de-banco", "que-es-el-roi-inmobiliario"],
  },
];

import { applyFeaturedBlogPatches } from "@/lib/marketing/blog-featured-content";
import { applyBlogCovers, assignInlineImagesToGuides } from "@/lib/marketing/blog-apply-media";
import { applyBlogGuideExpansions } from "@/lib/marketing/blog-guide-expansions";
applyBlogGuideExpansions(GUIDES);
applyFeaturedBlogPatches(GUIDES);
applyBlogCovers(GUIDES);
assignInlineImagesToGuides(GUIDES);

export function guideHref(g: Guide): string {
  return `/guias/${g.category}/${g.slug}`;
}

export function blogHref(g: Guide | string): string {
  const slug = typeof g === "string" ? g : g.slug;
  return `/blog/${slug}`;
}

export function findGuideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

export function findGuide(category: string, slug: string): Guide | undefined {
  return GUIDES.find((g) => g.category === category && g.slug === slug);
}
