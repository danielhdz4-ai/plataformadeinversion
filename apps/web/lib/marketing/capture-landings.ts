import type { ImageId } from "@/lib/images";
import { applyCaptureLandingsEditorial } from "@/lib/marketing/capture-landings-editorial";

export type CaptureLandingStoryBlock = {
  title: string;
  paragraphs: string[];
  imageId: ImageId;
};

export type CaptureLandingConfig = {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  heroTitle: string;
  heroIntro: string;
  discountCarouselTitle: string;
  roiCarouselTitle: string;
  differentiator: {
    headline: string;
    pillars: { title: string; text: string }[];
  };
  imageStory: CaptureLandingStoryBlock[];
  prose: { h2: string; paragraphs?: string[]; ul?: string[] }[];
  faq: { q: string; a: string }[];
  showcase?: { bankOnly?: boolean };
};

const BASE = "/captacion";

export function captureLandingPath(slug: string): string {
  return `${BASE}/${slug}`;
}

export const CAPTURE_LANDINGS: CaptureLandingConfig[] = [
  {
    slug: "invertir-alquiler-rentabilidad",
    metaTitle: "Invertir en alquiler con rentabilidad auditable",
    metaDescription:
      "Compara pisos para alquilar con ROI neto, ITP autonómico y renta por comparables. Escaparate nacional con score explicable. Empieza gratis.",
    eyebrow: "Captación · renta",
    heroTitle: "Invierte en alquiler con rentabilidad que puedes auditar, no adivinar",
    heroIntro:
      "Misma fórmula en todas las tarjetas: precio, valoración, renta estimada y ROI neto con impuestos y cierre. Ordenamos por datos, no por quién paga más en el portal.",
    discountCarouselTitle: "Alquiler: más margen bajo valoración",
    roiCarouselTitle: "Alquiler: mejor ROI neto estimado",
    differentiator: {
      headline: "Tres razones para no usar solo Idealista",
      pillars: [
        {
          title: "ROI neto homogéneo",
          text: "ITP de tu comunidad, notaría, registro y vacíos estimados en la misma calculadora para comparar Madrid con Murcia con justicia.",
        },
        {
          title: "Renta por comparables",
          text: "Priorizamos alquileres recientes del entorno; si no hay muestra, SERPAVI municipal con etiqueta de confianza.",
        },
        {
          title: "Score explicable",
          text: "Cada punto del ranking tiene peso publicado: descuento, rentabilidad, frescura del anuncio y calidad de la renta.",
        },
      ],
    },
    imageStory: [
      {
        title: "Del anuncio al cashflow",
        paragraphs: [
          "Abres la ficha y ves coste real de compra y renta mensual estimada sin exportar a Excel.",
          "Guardas favoritos y recibes alertas cuando entra algo mejor en tu CP.",
        ],
        imageId: "interior-claro",
      },
      {
        title: "Compara ciudades con la misma regla",
        paragraphs: [
          "El ranking nacional no premia titulares llamativos: penaliza rentas sin comparables y descuentos sin confianza A/B.",
        ],
        imageId: "bloques-arbolado",
      },
    ],
    prose: [
      {
        h2: "Buy-to-let con criterio, no con intuición",
        paragraphs: [
          "Un inversor en alquiler necesita ordenar cientos de anuncios por rentabilidad neta comparable. Los portales mezclan turísticos, garajes y precios de salida irreales.",
          "Radar Inversión filtra vivienda residencial, aplica valoración v2 y estima renta con comparables o referencias oficiales antes de mostrar un descuento verificado.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Garantizáis la renta?",
        a: "No. Los números son orientativos para priorizar visitas; revisa inquilino, comunidad y estado en sitio.",
      },
      {
        q: "¿Puedo probar sin tarjeta?",
        a: "Sí. Registro en un paso y escaparate real en menos de dos minutos.",
      },
    ],
  },
  {
    slug: "primer-piso-inversion",
    metaTitle: "Tu primer piso de inversión, con método",
    metaDescription:
      "Guía práctica para el primer piso de inversión: score, descuento verificado y calculadora de compra. Radar Inversión gratis sin permanencia.",
    eyebrow: "Captación · primer piso",
    heroTitle: "Tu primer piso de inversión, sin ir portal por portal",
    heroIntro:
      "Checklist integrado en cada tarjeta: valoración, renta, impuestos y enlace al anuncio original. Empiezas con plan Gratis y escalas cuando necesites escáner y alertas.",
    discountCarouselTitle: "Primer filtro: descuento verificado",
    roiCarouselTitle: "Primer filtro: rentabilidad neta",
    differentiator: {
      headline: "Lo que un principiante no debería hacer a mano",
      pillars: [
        {
          title: "Sin titulares mágicos",
          text: "Si el descuento no tiene confianza A/B, no lo vendemos como verificado aunque el anuncio grite «oportunidad».",
        },
        {
          title: "Metodología pública",
          text: "Pesos del score y fuentes (Notariado, Catastro, INE) en /metodologia y /fuentes-de-datos.",
        },
        {
          title: "Un escáner al mes",
          text: "En Gratis pruebas el mapa por CP; Starter desbloquea escaneos ilimitados y alertas email.",
        },
      ],
    },
    imageStory: [
      {
        title: "Aprende con datos reales",
        paragraphs: [
          "El escaparate muestra inmuebles vivos del radar: mismas reglas que verás dentro de la app tras registrarte.",
        ],
        imageId: "reunion-1",
      },
    ],
    prose: [
      {
        h2: "Primer piso: priorizar antes de visitar",
        paragraphs: [
          "La mayoría de errores del primer inversor ocurren antes de la visita: comparar precios brutos sin ITP o rentas inventadas.",
          "Usa el score para acotar a diez fichas, visita tres y negocia con el anuncio original en la mano.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Sustituye a un asesor?",
        a: "No. Te da datos para hacer mejores preguntas a gestoría, banco y tasador.",
      },
    ],
  },
  {
    slug: "escanear-zona-codigo-postal",
    metaTitle: "Escáner de inversión por código postal",
    metaDescription:
      "Escanea tu CP o polígono y ordena oportunidades por score. Inventario geocodificado de toda España. Prueba el radar gratis.",
    eyebrow: "Captación · escáner",
    heroTitle: "Escanea tu código postal y ordena oportunidades por score",
    heroIntro:
      "Dibuja zona en el mapa o escribe un CP de cinco dígitos: el radar importa anuncios activos, calcula ROI y los ordena por calidad de datos, no por patrocinio.",
    discountCarouselTitle: "Zona nacional: mayor descuento",
    roiCarouselTitle: "Zona nacional: mejor score",
    differentiator: {
      headline: "Geografía que entiende el inversor",
      pillars: [
        {
          title: "Radio inteligente",
          text: "Ajustamos el radio según densidad del bbox para no mezclar barrios inconexos.",
        },
        {
          title: "Stock en vivo",
          text: "Anuncios activos de múltiples portales y servicers en la misma taxonomía.",
        },
        {
          title: "Export y alertas",
          text: "En planes de pago guardas la zona y recibes email cuando entra algo que cumple tus umbrales.",
        },
      ],
    },
    imageStory: [
      {
        title: "Mapa + escaparate",
        paragraphs: [
          "Visualiza pins y abre la ficha con desglose del score sin cambiar de herramienta.",
        ],
        imageId: "skyline-tejados",
      },
    ],
    prose: [
      {
        h2: "De tu barrio al ranking nacional",
        paragraphs: [
          "Muchos inversores empiezan en su ciudad y acaban comparando con otras CCAA. El escáner usa las mismas reglas en todos los CP.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Cuántos escaneos incluye Gratis?",
        a: "Uno al mes; Starter y Plus amplían cupos y alertas.",
      },
    ],
  },
  {
    slug: "alertas-pisos-bajo-mercado",
    metaTitle: "Alertas de pisos bajo mercado por email",
    metaDescription:
      "Configura zonas y umbrales: te avisamos cuando aparece un inmueble con descuento verificado o ROI alto. Radar Inversión.",
    eyebrow: "Captación · alertas",
    heroTitle: "Alertas cuando entra un piso bajo mercado en tus zonas",
    heroIntro:
      "Define CP, precio máximo y descuento mínimo. El radar vigila el inventario nacional y te envía email con enlace a la ficha, sin grupos de Telegram ni ruido.",
    discountCarouselTitle: "Así lucen las alertas en el escaparate",
    roiCarouselTitle: "Oportunidades que disparan ROI alto",
    differentiator: {
      headline: "Alertas con criterio, no spam",
      pillars: [
        {
          title: "Umbrales tuyos",
          text: "Descuento mínimo, score y antigüedad del anuncio configurable por zona.",
        },
        {
          title: "Solo datos trazables",
          text: "Priorizamos avisos con confianza A/B en valoración y renta defendible.",
        },
        {
          title: "Enlace al portal",
          text: "Cada alerta lleva a la ficha interna y al anuncio original para pujar a tiempo.",
        },
      ],
    },
    imageStory: [
      {
        title: "Vigilancia 24/7 del catálogo",
        paragraphs: [
          "El inventario se refresca a diario; las alertas comparan contra tu última visita, no contra una foto antigua.",
        ],
        imageId: "torre-oscura",
      },
    ],
    prose: [
      {
        h2: "No pierdas el anuncio que cumple tu tesis",
        paragraphs: [
          "Los mejores descuentos duran pocos días. Las alertas automatizan la primera capa de filtrado que hoy haces refrescando portales.",
        ],
      },
    ],
    faq: [
      {
        q: "¿En qué plan están las alertas?",
        a: "Starter y Plus; Gratis puede explorar el escaparate y probar un escáner.",
      },
    ],
  },
  {
    slug: "piso-reforma-reventa",
    metaTitle: "Inversión en piso a reformar y reventa",
    metaDescription:
      "Flipping con datos: compra, obra estimada y margen antes de pujar. Comparables de venta y alquiler en Radar Inversión.",
    eyebrow: "Captación · reforma",
    heroTitle: "Flipping con datos: compra, reforma y margen antes de pujar",
    heroIntro:
      "Identifica pisos a reformar con descuento frente a valoración y simula coste de obra conservador en la calculadora. Mismo motor de renta y reventa por comparable.",
    discountCarouselTitle: "Reforma: mayor hueco bajo valoración",
    roiCarouselTitle: "Reforma: score alto con margen",
    differentiator: {
      headline: "Reforma sin fantasía en el Excel",
      pillars: [
        {
          title: "Precio de entrada claro",
          text: "Valoración notarial del CP como ancla, no el «antes» del anuncio.",
        },
        {
          title: "Obra en la calculadora",
          text: "Suma ITP, cierre y partida de reforma antes de mirar el beneficio.",
        },
        {
          title: "Salida por comparables",
          text: "Contrastamos con ventas y alquileres recientes para no inflar el ARV.",
        },
      ],
    },
    imageStory: [
      {
        title: "Piso a reformar, números reales",
        paragraphs: [
          "Fotos de stock sin maquillaje: el score penaliza datos incompletos aunque el título prometa oro.",
        ],
        imageId: "piso-a-reformar-salon",
      },
    ],
    prose: [
      {
        h2: "Flipping: el margen está en la compra",
        paragraphs: [
          "La reforma mata rentabilidades si pagas de más al entrar. Usa descuento verificado y coste total para decidir si merece visita de arquitecto.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Tasáis el coste de obra?",
        a: "No. Puedes cargar tu presupuesto en la calculadora y guardar el escenario.",
      },
    ],
  },
  {
    slug: "invertir-habitaciones-vs-piso",
    metaTitle: "Invertir en habitaciones vs piso completo",
    metaDescription:
      "Compara rentabilidad por habitaciones y piso entero con mismos comparables. Plan Plus en Radar Inversión.",
    eyebrow: "Captación · habitaciones",
    heroTitle: "Habitaciones vs piso completo: misma ficha, dos escenarios",
    heroIntro:
      "Algunos mercados rentan por habitación mejor que por unidad entera. El radar etiqueta supuestos y en ficha Plus ves comparables de habitación frente a alquiler tradicional.",
    discountCarouselTitle: "Stock rentable por habitaciones",
    roiCarouselTitle: "Stock rentable piso completo",
    differentiator: {
      headline: "Estrategia habitaciones con datos",
      pillars: [
        {
          title: "Comparables de habitación",
          text: "Cuando hay muestra en el entorno, renta por habitación separada del piso íntegro.",
        },
        {
          title: "Normativa local",
          text: "Te recordamos verificar licencias y límites municipales en visita; no somos asesores legales.",
        },
        {
          title: "ROI bajo misma lupa",
          text: "Misma provisión de vacíos e impuestos para comparar estrategias sin trucos.",
        },
      ],
    },
    imageStory: [
      {
        title: "Coliving y piso tradicional",
        paragraphs: [
          "Dos modelos de ingreso en la misma ciudad pueden divergir 2–3 puntos de yield neto.",
        ],
        imageId: "interior-calido",
      },
    ],
    prose: [
      {
        h2: "No extrapoles el bruto del piso entero",
        paragraphs: [
          "Dividir el alquiler entre habitaciones sin mirar vacíos y rotación infla el retorno. Usa comparables de habitación cuando existan.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Qué plan incluye habitaciones?",
        a: "Comparables de habitación y escenarios avanzados en Plus; detalle en /precios.",
      },
    ],
  },
  {
    slug: "pisos-bancos-servicers",
    metaTitle: "Pisos de bancos y servicers con descuento verificado",
    metaDescription:
      "Hipoges, Solvia, Altamira y Servihabitat en el mismo radar que particulares. Descuento A/B y ROI neto.",
    eyebrow: "Captación · bancos",
    heroTitle: "Pisos de bancos y servicers, comparables con el resto del mercado",
    heroIntro:
      "No hace falta cazar subastas caóticas: reunimos activos de servicers publicados en portales con la misma score card que el stock particular.",
    discountCarouselTitle: "Servicers: descuento verificado",
    roiCarouselTitle: "Servicers: mejor score",
    differentiator: {
      headline: "Inventario bancario sin ruido",
      pillars: [
        {
          title: "Misma taxonomía",
          text: "Hipoges, Solvia, Altamira, Servihabitat y particulares en un solo ranking.",
        },
        {
          title: "Foto real obligatoria",
          text: "Sin placeholders: si no hay imagen fiable, la tarjeta no entra al escaparate.",
        },
        {
          title: "Enlace al portal",
          text: "Siempre el anuncio original para tramitar con el servicer o agencia.",
        },
      ],
    },
    imageStory: [
      {
        title: "Activos institucionales en contexto",
        paragraphs: [
          "Compara un piso de banco con vecinos del mismo CP con datos notariales equivalentes.",
        ],
        imageId: "edificio-ladrillo-balcones",
      },
    ],
    prose: [
      {
        h2: "Bancos sí, pero con método",
        paragraphs: [
          "El stock de servicers puede estar bien o mal de precio. El descuento verificado evita confundir marketing bancario con margen real.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Sois intermediarios?",
        a: "No. Analizamos anuncios públicos y enlazamos al portal; no cobramos comisión al vendedor.",
      },
    ],
    showcase: { bankOnly: true },
  },
  {
    slug: "como-funciona-radar-inversion",
    metaTitle: "Cómo funciona Radar Inversión: plataforma, score y datos",
    metaDescription:
      "Guía completa: inventario nacional, valoración, renta comparables, score 0-100 y ROI neto. Empieza gratis o suscríbete con Stripe para escáner y alertas.",
    eyebrow: "Captación · plataforma",
    heroTitle: "Cómo funciona Radar Inversión: del anuncio al número que decide",
    heroIntro:
      "Recopilamos ventas activas de portales públicos, estimamos valoración y renta con las mismas reglas en toda España, y ordenamos por score explicable. Sin tarjeta en el plan Gratis; pago con Stripe cuando quieras escáner y alertas.",
    discountCarouselTitle: "Ejemplos reales: mayor descuento verificado",
    roiCarouselTitle: "Ejemplos reales: mejor ROI neto en vitrina",
    differentiator: {
      headline: "La plataforma en tres capas",
      pillars: [
        {
          title: "Catálogo vivo",
          text: "Anuncios activos geocodificados; lo que deja de verse en portales sale del radar en días, no en meses.",
        },
        {
          title: "Motor de valoración v2",
          text: "Descuento frente a referencia notarial del CP, con confianza A/B antes de llamarlo verificado.",
        },
        {
          title: "Decisión con ROI neto",
          text: "ITP autonómico, cierre y vacíos en la misma calculadora en web y app.",
        },
      ],
    },
    imageStory: [],
    prose: [],
    faq: [],
  },
  {
    slug: "escaner-inversion-inmobiliaria",
    metaTitle: "Escáner de inversión inmobiliaria por mapa y CP",
    metaDescription:
      "Dibuja zona o escribe código postal: ordena pisos por score, ROI y descuento. Prueba el escáner gratis; planes de pago con Stripe.",
    eyebrow: "Captación · escáner producto",
    heroTitle: "Escáner de inversión: tu barrio en el mapa, ordenado por score",
    heroIntro:
      "Importa un CP o dibuja un polígono: el radar lista oportunidades con foto real, enlace al portal y desglose del ranking. Un escaneo al mes en Gratis; ilimitado en planes de pago.",
    discountCarouselTitle: "Lo que verías al escanear hoy: descuento",
    roiCarouselTitle: "Lo que verías al escanear hoy: rentabilidad",
    differentiator: {
      headline: "Qué hace el escáner que un filtro de Idealista no hace",
      pillars: [
        {
          title: "Misma score card que el nacional",
          text: "Valoración, renta y ROI neto comparables entre barrios y CCAA.",
        },
        {
          title: "Ingestión por zona",
          text: "En escaneos profundos refrescamos el polígono y archivamos lo que ya no está publicado.",
        },
        {
          title: "Guardar y alertar",
          text: "Starter/Plus: guardas la zona y Stripe activa alertas cuando entra un chollo que cumple tus umbrales.",
        },
      ],
    },
    imageStory: [],
    prose: [],
    faq: [],
  },
  {
    slug: "encontrar-chollos-inmobiliarios",
    metaTitle: "Cómo encontrar chollos inmobiliarios en España",
    metaDescription:
      "Descuentos verificados, score alto y alertas por zona. Encuentra pisos bajo mercado sin scroll infinito. Radar Inversión gratis; suscripción Stripe.",
    eyebrow: "Captación · chollos",
    heroTitle: "Cómo encontrar chollos inmobiliarios sin vivir en portales",
    heroIntro:
      "Un chollo aquí no es un titular: es descuento con confianza A/B, renta defendible y ROI neto en la misma ficha. Vitamina con alertas email en planes de pago.",
    discountCarouselTitle: "Chollos de hoy: hueco bajo valoración",
    roiCarouselTitle: "Chollos de hoy: score y ROI",
    differentiator: {
      headline: "Tres filtros antes de llamarlo chollo",
      pillars: [
        {
          title: "Descuento verificado",
          text: "No contamos «-15 %» del anuncio si la valoración del CP no lo respalda.",
        },
        {
          title: "Renta con muestra",
          text: "Priorizamos comparables; si no hay, etiquetamos confianza baja y bajamos el ranking.",
        },
        {
          title: "Frescura del anuncio",
          text: "La vitrina prioriza inventario visto en portales en las últimas semanas.",
        },
      ],
    },
    imageStory: [],
    prose: [],
    faq: [],
  },
  {
    slug: "radar-sin-ruido-portales",
    metaTitle: "Radar de inversión sin ruido de portales",
    metaDescription:
      "Menos scroll, más criterio: inventario nacional ordenado por score explicable. Empieza gratis en Radar Inversión.",
    eyebrow: "Captación · productividad",
    heroTitle: "Menos scroll infinito, más criterio: el radar que prioriza por datos",
    heroIntro:
      "Para inversores ocupados: filtramos basura, ordenamos por score y te dejamos en diez fichas accionables en lugar de quinientas pestañas abiertas.",
    discountCarouselTitle: "Lo mejor del catálogo hoy: descuento",
    roiCarouselTitle: "Lo mejor del catálogo hoy: ROI",
    differentiator: {
      headline: "Productividad para inversores",
      pillars: [
        {
          title: "Depuración agresiva",
          text: "Garajes, locales y precios redondos fuera antes del ranking.",
        },
        {
          title: "Diversidad geográfica",
          text: "Cap por ciudad en el escaparate para que veas España, no solo capital.",
        },
        {
          title: "Sincero con la renta",
          text: "Si la confianza es baja, el anuncio baja aunque el titular sea llamativo.",
        },
      ],
    },
    imageStory: [
      {
        title: "Una tarde, diez fichas",
        paragraphs: [
          "El objetivo no es verte más anuncios, sino descartar más rápido lo que no cumple tu tesis.",
        ],
        imageId: "edificio-moderno",
      },
    ],
    prose: [
      {
        h2: "Tiempo es el activo escaso",
        paragraphs: [
          "Cada hora en portales sin método es una hora sin analizar alternativas mejores. El radar estandariza la comparación.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Puedo usarlo solo en móvil?",
        a: "Sí. La app web está optimizada para revisar oportunidades en cualquier dispositivo.",
      },
    ],
  },
  {
    slug: "que-es-radar-inversion",
    metaTitle: "Qué es Radar Inversión: plataforma de oportunidades inmobiliarias en España",
    metaDescription:
      "Radar Inversión explicado: busca las mejores oportunidades en el sector inmobiliario español, score, descuento verificado y escáner nacional. Regístrate gratis; Starter 29 € o Plus 39 €/mes.",
    eyebrow: "Captación · plataforma",
    heroTitle: "¿Qué es Radar Inversión? El radar diseñado para todo el inmobiliario de España",
    heroIntro:
      "No es un portal más: es una plataforma para encontrar inmuebles para invertir con reglas publicadas, datos de renta y un abanico de herramientas —escaparate, chollos, escáner por CP, bancos y reforma— para decidir con método. Entra, regístrate gratis y elige entre dos planes de pago cuando necesites más profundidad.",
    discountCarouselTitle: "Hoy en España: mayor hueco bajo valoración",
    roiCarouselTitle: "Hoy en España: mejor score y ROI en vitrina",
    differentiator: {
      headline: "Un abanico de formas de encontrar inmuebles para invertir",
      pillars: [
        {
          title: "Escaparate nacional verificado",
          text: "Cientos de oportunidades ordenadas por score: descuento con confianza A/B, renta trazable y frescura del anuncio.",
        },
        {
          title: "Escáner por zona",
          text: "Dibuja un polígono o elige un CP y analiza lo que hay ahora, no lo que había hace meses en un favorito olvidado.",
        },
        {
          title: "Chollos y bancos",
          text: "Líneas dedicadas a precio bajo y servicers: misma ficha con valoración, renta y enlace al anuncio original.",
        },
      ],
    },
    imageStory: [],
    prose: [],
    faq: [],
  },
  {
    slug: "mejores-inmuebles-para-invertir-espana",
    metaTitle: "Mejores inmuebles para invertir en España al mejor precio | Radar Inversión",
    metaDescription:
      "Los mejores inmuebles a los mejores precios que el dato permite detectar en España. Ranking por score, ROI y descuento. Crea cuenta gratis; planes Starter (29 €) y Plus (39 €).",
    eyebrow: "Captación · ranking",
    heroTitle: "Los mejores inmuebles para invertir en España — al mejor precio que el dato deja ver",
    heroIntro:
      "En Radar Inversión no prometemos milagros: prometemos comparar con la misma regla en todo el país. Si un piso en Murcia y otro en Zaragoza compiten, lo hacen por score, descuento verificado y renta —no por quién paga más visibilidad. Regístrate, explora gratis y pasa a Starter o Plus cuando quieras escáner ilimitado, alertas y fichas completas.",
    discountCarouselTitle: "Mejores precios relativos: descuento frente a valoración",
    roiCarouselTitle: "Mejores fichas hoy: ROI y score en vitrina",
    differentiator: {
      headline: "Cómo definimos «mejor inmueble» sin marketing vacío",
      pillars: [
        {
          title: "Precio vs valoración del entorno",
          text: "Cruzamos anuncio con referencias notariales y modelo documentado: el «barato» debe ser barato con evidencia.",
        },
        {
          title: "Renta que aguanta auditoría",
          text: "Comparables reales cuando existen; si no, confianza baja y el ranking castiga el titular llamativo.",
        },
        {
          title: "Todo España, no solo capital",
          text: "Cap de diversidad en vitrina para que veas oportunidades fuera del eje Madrid–Barcelona.",
        },
      ],
    },
    imageStory: [],
    prose: [],
    faq: [],
  },
];

applyCaptureLandingsEditorial(CAPTURE_LANDINGS);

export function getCaptureLanding(slug: string): CaptureLandingConfig | undefined {
  return CAPTURE_LANDINGS.find((l) => l.slug === slug);
}

export const CAPTURE_LANDING_SLUGS = CAPTURE_LANDINGS.map((l) => l.slug);