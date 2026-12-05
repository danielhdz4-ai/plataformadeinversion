/** Textos de la home. Las variantes del H1 permiten pruebas A/B. */
export const HERO_VARIANTS = {
  a: {
    title: "Encuentra pisos para invertir con datos, no con intuición.",
    subtitle:
      "Score de 0 a 100 explicable, ROI neto estimado y descuento frente a la valoración notarial y del INE. Todo lo que necesitas para decidir, en un solo radar.",
  },
} as const;

export const HERO_BULLETS: { lead: string; rest: string }[] = [
  { lead: "Solo lo que merece la pena", rest: "— filtramos anuncios sin descuento ni rentabilidad." },
  { lead: "ROI neto con ITP e hipoteca", rest: "— el coste real de compra, no la rentabilidad de folleto." },
  { lead: "Datos oficiales", rest: "— Catastro, Notariado e INE como referencia." },
  { lead: "Escaparate nacional", rest: "— actualizado a diario con anuncios activos." },
];

export const STEPS = [
  {
    n: "01",
    title: "Elige zona o todo el país",
    text: "Empieza por el escaparate nacional o delimita una zona en el mapa por código postal, municipio o provincia.",
  },
  {
    n: "02",
    title: "Mira el score y el desglose",
    text: "Cada oportunidad lleva un score de 0 a 100 y la explicación punto a punto: descuento, rentabilidad, frescura y confianza de la renta.",
  },
  {
    n: "03",
    title: "Calcula y guarda",
    text: "Simula compra, hipoteca y alquiler con la calculadora, guarda las favoritas y activa alertas para no perder ninguna.",
  },
] as const;

export type ServiceItem = {
  slug: string;
  title: string;
  kicker: string;
  summary: string;
  description: string;
  points: string[];
  facts: [string, string];
  keyword: string;
  seoTitle: string;
  seoDescription: string;
  visual: "showcase" | "radar" | "calculator" | "rooms" | "ai" | "alerts" | "notary";
};

export const SERVICES: ServiceItem[] = [
  {
    slug: "escaparate-oportunidades",
    title: "Escaparate de oportunidades",
    kicker: "Servicio 01",
    summary: "Un escaparate nacional de pisos con descuento real frente a su valoración, ordenados por score.",
    description:
      "El escaparate reúne los anuncios activos de toda España y deja arriba los que combinan descuento frente a valoración, rentabilidad estimada y frescura. Cada tarjeta enseña precio, valoración, descuento, ROI neto y score, con enlace al anuncio original.",
    points: [
      "Colecciones por rango de precio: hasta 50.000, 100.000, 200.000 y 350.000 €.",
      "Reparto nacional: no solo Madrid y Barcelona, también provincias con menos ruido.",
      "Filtros combinables por código postal, municipio y provincia.",
    ],
    facts: ["Cobertura nacional", "Actualización diaria"],
    keyword: "pisos con descuento",
    seoTitle: "Escaparate de oportunidades inmobiliarias con descuento",
    seoDescription:
      "Pisos con descuento real frente a su valoración, ordenados por score y con ROI neto. Escaparate nacional actualizado a diario.",
    visual: "showcase",
  },
  {
    slug: "radar-por-zona",
    title: "Radar por zona",
    kicker: "Servicio 02",
    summary: "Dibuja una zona en el mapa y analiza todo el inventario de esa área en un solo escaneo.",
    description:
      "El radar te deja buscar pisos para invertir por zona: eliges centro y radio, y la plataforma analiza los anuncios de esa área con el mismo score y los mismos cálculos que el escaparate. El mapa muestra cada oportunidad con su ROI.",
    points: [
      "Escaneo por radio sobre cualquier punto de España.",
      "Pins con el ROI de cada oportunidad y ficha al hacer clic.",
      "Vista mapa, listado o rejilla sobre los mismos resultados.",
    ],
    facts: ["Mapa interactivo", "Score en cada pin"],
    keyword: "buscar pisos para invertir por zona",
    seoTitle: "Radar por zona: busca pisos para invertir en el mapa",
    seoDescription:
      "Escanea una zona de España en el mapa y descubre pisos para invertir con score, descuento y ROI neto en cada punto.",
    visual: "radar",
  },
  {
    slug: "calculadora-rentabilidad",
    title: "Calculadora buy-to-let",
    kicker: "Servicio 03",
    summary: "Simula compra para alquilar con impuestos, gastos, hipoteca y flujo de caja.",
    description:
      "La calculadora aplica el ITP de la comunidad autónoma, los gastos de cierre, la hipoteca y una provisión de gastos de explotación para darte ROI neto, cash flow y rentabilidad sobre capital invertido. Incluye modos de alquiler turístico y flipping.",
    points: [
      "Coste real de compra: ITP, notaría, registro y gestoría.",
      "Comparativa con y sin apalancamiento.",
      "Presets y exportación a PDF en el plan Plus.",
    ],
    facts: ["ROI neto y cash flow", "Hipoteca incluida"],
    keyword: "calculadora rentabilidad alquiler",
    seoTitle: "Calculadora de rentabilidad de alquiler buy-to-let",
    seoDescription:
      "Calcula ROI neto, cash flow y rentabilidad sobre capital con ITP, gastos de compra e hipoteca. Con y sin apalancamiento.",
    visual: "calculator",
  },
  {
    slug: "alquiler-por-habitaciones",
    title: "Alquiler por habitaciones",
    kicker: "Servicio 04",
    summary: "Evalúa si un piso rinde más alquilado por habitaciones que como vivienda completa.",
    description:
      "Compara la renta de alquilar el piso completo con la suma de las habitaciones usando comparables de habitaciones cercanos. Ayuda a descartar o priorizar pisos grandes con varias habitaciones.",
    points: [
      "Comparables de habitaciones por zona.",
      "Renta completa frente a renta por habitaciones.",
      "Disponible en el plan Plus.",
    ],
    facts: ["Comparables por zona", "Plan Plus"],
    keyword: "rentabilidad alquiler por habitaciones",
    seoTitle: "Rentabilidad del alquiler por habitaciones",
    seoDescription:
      "Compara la rentabilidad de alquilar un piso completo o por habitaciones con comparables reales de la zona.",
    visual: "rooms",
  },
  {
    slug: "analisis-ia-inmuebles",
    title: "Análisis IA del anuncio",
    kicker: "Servicio 05",
    summary: "Un análisis en lenguaje claro de cada anuncio: puntos fuertes, riesgos y preguntas que hacer.",
    description:
      "El análisis con IA lee el anuncio y los datos oficiales asociados y resume qué lo hace interesante, qué señales de cautela hay y qué conviene comprobar antes de visitar. Es una ayuda para priorizar, no una tasación ni asesoramiento.",
    points: [
      "Resumen del anuncio y de la zona.",
      "Señales de cautela y preguntas para el vendedor.",
      "Cupo mensual por plan: 10 en Starter, 100 en Plus.",
    ],
    facts: ["Resumen en segundos", "Cupo mensual por plan"],
    keyword: "analizar un piso antes de comprar",
    seoTitle: "Analizar un piso antes de comprar con IA",
    seoDescription:
      "Análisis con IA de cada anuncio: puntos fuertes, riesgos y qué comprobar antes de comprar un piso para invertir.",
    visual: "ai",
  },
  {
    slug: "alertas-oportunidades",
    title: "Alertas y guardados",
    kicker: "Servicio 06",
    summary: "Guarda tus favoritas y recibe un aviso por email cuando aparezca algo que encaje.",
    description:
      "Define zona, precio y descuento mínimo y recibe alertas cuando entren nuevas oportunidades. Los guardados conservan tus candidatas para compararlas con calma.",
    points: [
      "Alertas por email con tus criterios.",
      "Lista de guardados para comparar candidatas.",
      "3 alertas en Starter; ilimitadas y diarias en Plus.",
    ],
    facts: ["Aviso por email", "Guardados por plan"],
    keyword: "alertas pisos baratos",
    seoTitle: "Alertas de pisos baratos y oportunidades",
    seoDescription:
      "Recibe alertas por email cuando aparezcan pisos con descuento en tu zona y guarda tus candidatas para compararlas.",
    visual: "alerts",
  },
  {
    slug: "valoracion-notarial",
    title: "Valoración notarial y datos oficiales",
    kicker: "Servicio 07",
    summary: "Precio de referencia a partir de datos del Notariado, Catastro e INE para medir cada descuento.",
    description:
      "Cada descuento se calcula frente a una valoración de referencia construida con precios de compraventa notariales, datos catastrales e indicadores del INE. Así sabes si un precio rebajado lo es de verdad.",
    points: [
      "Valoración orientativa por zona y código postal.",
      "Datos por sección censal (resumen en Starter, detalle en Plus).",
      "Metodología y fuentes explicadas en abierto.",
    ],
    facts: ["Notariado · Catastro · INE", "Metodología pública"],
    keyword: "precio real de venta notarial",
    seoTitle: "Valoración notarial: el precio real de venta",
    seoDescription:
      "Descubre el precio de referencia de una zona con datos del Notariado, Catastro e INE y mide el descuento real de cada anuncio.",
    visual: "notary",
  },
];

export const OFFICIAL_SOURCES = [
  {
    name: "Catastro",
    text: "Superficie, uso y año de construcción de los inmuebles para contrastar lo que dice el anuncio.",
  },
  {
    name: "Notariado",
    text: "Precios reales de compraventa escriturados, la mejor referencia para saber cuánto vale una zona.",
  },
  {
    name: "INE",
    text: "Indicadores demográficos y de renta por sección censal que explican la demanda de alquiler.",
  },
] as const;

export const FAQS: { q: string; a: string }[] = [
  {
    q: "¿Qué es el score de 0 a 100?",
    a: "Es una nota que resume cuánto merece la pena analizar un anuncio. Suma puntos por el descuento frente a la valoración de referencia, la rentabilidad estimada, el precio frente a su código postal, la frescura del anuncio y la confianza de la renta estimada. Cada ficha muestra el desglose punto a punto.",
  },
  {
    q: "¿De dónde salen los datos?",
    a: "Los anuncios proceden de portales inmobiliarios públicos y se contrastan con datos del Notariado (precios de compraventa), el Catastro (superficies y usos) y el INE (demografía y renta). En la página de fuentes de datos explicamos qué aporta cada una.",
  },
  {
    q: "¿Qué cobertura tiene el radar?",
    a: "Cobertura nacional por código postal. La densidad de anuncios varía por zona: hay más inventario en grandes ciudades y menos en municipios pequeños. Cuando una zona tiene poca muestra, lo indicamos y bajamos la confianza del cálculo.",
  },
  {
    q: "¿Cómo se calcula el ROI neto?",
    a: "Parte de la renta mensual estimada con comparables cercanos, descuenta una provisión de gastos (IBI, comunidad, seguro, mantenimiento y vacíos) y lo divide entre el coste total de compra, que incluye ITP de la comunidad, notaría, registro y gestoría. La fórmula es visible en la calculadora.",
  },
  {
    q: "¿Cuál es la diferencia entre Starter y Plus?",
    a: "Starter da acceso al escaparate completo, fichas con score desglosado, 15 scans al mes, 100 guardados, 3 alertas y 10 análisis con IA al mes. Plus añade scans ilimitados, guardados y alertas ilimitados y diarios, histórico de precios, alquiler por habitaciones, datos por sección censal en detalle, CRM ligero e informe PDF.",
  },
  {
    q: "¿Puedo cancelar cuando quiera?",
    a: "Sí. La suscripción es mensual y se puede cancelar en cualquier momento; mantienes el acceso hasta el final del periodo ya pagado. Las condiciones completas están en los términos y cancelación.",
  },
  {
    q: "¿Radar Inversión es asesoramiento financiero?",
    a: "No. Ofrecemos información y estimaciones basadas en datos públicos para ayudarte a priorizar oportunidades. No tramitamos compras, no tasamos ni sustituimos a un asesor. Rentabilidades pasadas o estimadas no garantizan resultados futuros.",
  },
  {
    q: "¿Los anuncios son exclusivos de Radar Inversión?",
    a: "No. Son anuncios públicos de portales. Mostramos una tarjeta ligera con la foto principal y siempre enlazamos al anuncio original, donde puedes contactar con el vendedor.",
  },
  {
    q: "¿Puedo probarlo gratis?",
    a: "Sí. El plan Gratis es una vista previa: puedes conocer la plataforma y ver hasta 10 oportunidades. Para fichas completas, análisis de mercado, enlaces a los anuncios originales, IA y exportación necesitas Starter o Plus. Sin tarjeta para registrarte.",
  },
];
