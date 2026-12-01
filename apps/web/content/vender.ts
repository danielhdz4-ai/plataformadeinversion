import type { ImageId } from "@/lib/images";

export type AssetTypeId =
  | "solares"
  | "locales-comerciales"
  | "naves-industriales"
  | "pisos-a-reformar"
  | "pisos-con-inquilinos"
  | "edificios";

export type VenderFaq = { q: string; a: string; legalDraft?: boolean };

export type AssetLandingContent = {
  id: AssetTypeId;
  slug: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  subtitle: string;
  problems: string[];
  solution: string;
  requirements: string[];
  faqs: VenderFaq[];
  heroImageId: ImageId;
  /** Overlay del hero en secciones oscuras (0–100). */
  heroOverlay?: number;
  sectionImageId?: ImageId;
  sectionImageOverlay?: number;
  sectionImagePosition?: string;
  sectionImageId2?: ImageId;
  pictogram: AssetTypeId;
};

export const VENDER_HUB = {
  h1: "Vende tu inmueble a inversores patrimoniales",
  seoTitle: "Vender inmueble a inversores en Barcelona | Radar Inversión",
  seoDescription:
    "Solares, locales, naves y viviendas difíciles de vender en Barcelona. Presentación confidencial a inversores patrimoniales. Sin publicar sin permiso.",
  subtitle:
    "Un canal boutique para activos que el mercado tradicional encarece o alarga: presentación confidencial a inversores con capital y criterio.",
  path: "/vender",
} as const;

export const VENDER_BARCELONA = {
  h1: "Vende tu inmueble en Barcelona y área metropolitana",
  seoTitle: "Vender inmueble en Barcelona a inversores | Radar Inversión",
  seoDescription:
    "Captación confidencial en Barcelona y área metropolitana. Solares, locales, naves y viviendas presentados a inversores patrimoniales con ficha ciega.",
  subtitle:
    "Priorizamos Barcelona ciudad y municipios del área metropolitana: sin promesas de venta ni precio, con valoración orientativa y ficha ciega a inversores.",
  municipios: [
    "Barcelona",
    "L'Hospitalet de Llobregat",
    "Badalona",
    "Sant Adrià de Besòs",
    "Santa Coloma de Gramenet",
    "Sant Cugat del Vallès",
    "Sabadell",
    "Terrassa",
    "Mataró",
  ],
  path: "/vender/barcelona",
} as const;

const STEPS = [
  "Cuéntanos tu inmueble con el formulario o por correo.",
  "Revisamos el caso y te damos una valoración orientativa, sin compromiso.",
  "Con tu autorización, presentamos una ficha ciega anonimizada a inversores patrimoniales.",
  "Te acompañamos en la negociación hasta notaría si hay interés alineado.",
] as const;

export const VENDER_PROCESS_STEPS = STEPS;

export const ASSET_TYPES: AssetLandingContent[] = [
  {
    id: "solares",
    slug: "solares",
    h1: "Vende tu solar en Barcelona",
    seoTitle: "Vender solar en Barcelona | Radar Inversión",
    seoDescription:
      "Solar urbano o en desarrollo en Barcelona y área metropolitana. Presentación confidencial a inversores patrimoniales. Valoración orientativa.",
    subtitle:
      "Suelo y parcelas con complejidad urbanística o de financiación: encaje con inversores que entienden plazos y tramitación.",
    problems: [
      "La financiación bancaria para suelo es limitada y alarga la venta al gran público.",
      "Urbanismo, calificación y cargas no siempre están claros en el anuncio convencional.",
      "El comprador final suele necesitar equipo técnico y legal que el particular no tiene a mano.",
      "Publicar con dirección exacta puede filtrar mal y quemar la negociación.",
    ],
    solution:
      "Seleccionamos inversores patrimoniales con experiencia en suelo y desarrollo en el ámbito de Barcelona. Trabajamos con ficha ciega hasta que autorices más detalle.",
    requirements: [
      "Referencia catastral o ubicación aproximada",
      "Superficie útil o solar y posible edificabilidad si la conoces",
      "Situación urbanística conocida (calificación, aprovechamiento)",
      "Cargas, servidumbres o arrendamientos asociados al suelo",
      "Documentación disponible (nota simple, proyecto previo si existe)",
    ],
    faqs: [
      {
        q: "¿Garantizáis la venta del solar?",
        a: "No. Actuamos como canal de presentación confidencial; cualquier oferta depende del mercado y de la due diligence del inversor.",
      },
      {
        q: "¿La valoración que enviáis es una tasación oficial?",
        a: "No. Es una valoración orientativa basada en la información que nos facilitas y en referencias de mercado. No sustituye a una tasación homologada.",
      },
      {
        q: "¿Publicáis mi solar en portales?",
        a: "No sin tu permiso expreso. El primer paso suele ser una ficha ciega sin dirección exacta para inversores cualificados.",
      },
      {
        q: "¿Trabajáis solo en Barcelona?",
        a: "Empezamos por Barcelona y área metropolitana; podemos valorar otros puntos de Cataluña si el activo encaja con la demanda que tenemos.",
      },
      {
        q: "¿Qué honorarios aplicáis?",
        a: "Te informamos por escrito antes de cualquier encargo. No hay comisiones ocultas en el formulario.",
      },
      {
        q: "¿Puedo vender si el planeamiento está pendiente?",
        a: "Depende del caso. Algunos inversores asumen riesgo urbanístico; otros no. Lo revisamos con la documentación que aportes.",
        legalDraft: true,
      },
    ],
    heroImageId: "solar-urbano-grua",
    heroOverlay: 58,
    sectionImageId: "suelo-urbanizacion-atardecer",
    sectionImageOverlay: 62,
    pictogram: "solares",
  },
  {
    id: "locales-comerciales",
    slug: "locales-comerciales",
    h1: "Vende tu local comercial en Barcelona",
    seoTitle: "Vender local comercial en Barcelona | Radar Inversión",
    seoDescription:
      "Locales comerciales y hostelería en Barcelona. Presentación discreta a inversores patrimoniales. Sin publicar sin tu autorización.",
    subtitle:
      "Locales en planta baja, esquina o con actividad cesada: conectamos con compradores que buscan renta o reposicionamiento.",
    problems: [
      "El comprador residencial rara vez encaja; el activo necesita perfil inversor.",
      "Licencias, usos y cargas en contratos de arrendamiento complican la due diligence.",
      "Locales vacíos o con rótulo antiguo generan desconfianza en anuncios masivos.",
      "Exponer la dirección exacta puede perjudicar negociaciones con arrendatarios.",
    ],
    solution:
      "Presentamos el local a inversores que compran por ticket, rentabilidad y zona, no por emocionalidad. Ficha ciega y confidencialidad por defecto.",
    requirements: [
      "Ubicación (calle o CP; dirección exacta solo si lo autorizas después)",
      "Superficie aproximada y planta",
      "Uso actual y licencia de actividad si existe",
      "Situación de arrendamiento (libre, con contrato, renta aproximada)",
      "IBI, comunidad y cargas relevantes",
    ],
    faqs: [
      { q: "¿Vendéis locales con inquilino?", a: "Sí, si el contrato y la renta son claros. Es un perfil habitual para inversores patrimoniales." },
      { q: "¿Es obligatorio tener licencia al día?", a: "Ayuda, pero no siempre bloquea: depende del comprador y del uso previsto.", legalDraft: true },
      { q: "¿Cuánto tarda el proceso?", a: "No hay plazo garantizado. Primero revisamos información y solo entonces contactamos inversores alineados." },
      { q: "¿Podéis tasar el local?", a: "Ofrecemos valoración orientativa, no tasación oficial ni vinculante." },
      { q: "¿Trabajáis con cadenas de retail?", a: "Nos centramos en particulares y pequeños propietarios en la fase inicial." },
      { q: "¿Qué pasa si no hay fotos?", a: "Podemos avanzar con datos básicos; las visitas se coordinan después y siempre con tu consentimiento." },
    ],
    heroImageId: "locales-soportal",
    heroOverlay: 58,
    sectionImageId: "calle-comercial-peatonal",
    sectionImageOverlay: 45,
    sectionImagePosition: "72% 38%",
    sectionImageId2: "local-cerrado-bn",
    pictogram: "locales-comerciales",
  },
  {
    id: "naves-industriales",
    slug: "naves-industriales",
    h1: "Vende tu nave industrial",
    seoTitle: "Vender nave industrial en Barcelona | Radar Inversión",
    seoDescription:
      "Naves y locales logísticos en polígonos del área de Barcelona. Captación confidencial para inversores patrimoniales. Valoración orientativa.",
    subtitle:
      "Activos industriales y logísticos donde el comprador necesita entender uso, licencias y explotación.",
    problems: [
      "El mercado generalista no filtra bien por uso industrial o logístico.",
      "Licencias, contaminación y cargas técnicas ralentizan compradores poco cualificados.",
      "La financiación para naves requiere inversores con experiencia en el segmento.",
      "Publicar datos sensibles del polígono puede alertar a competidores o arrendatarios.",
    ],
    solution:
      "Canalizamos la oportunidad hacia inversores que ya compran naves y locales logísticos en Cataluña, con ficha ciega y datos técnicos progresivos.",
    requirements: [
      "Ubicación del polígono o municipio",
      "Superficie construida y solar aproximada",
      "Uso actual y licencia de actividad",
      "Situación (libre, alquilada, mixta) y renta si aplica",
      "Certificado energético o instalaciones especiales si las conoces",
    ],
    faqs: [
      { q: "¿Compráis vosotros la nave?", a: "No. Facilitamos el contacto con inversores interesados; la operación la cierran las partes con sus asesores." },
      { q: "¿Aceptáis naves con actividad en curso?", a: "Sí, si el contrato y la renta son comprensibles para el comprador." },
      { q: "¿La valoración incluye maquinaria?", a: "Solo si nos lo indicas; normalmente valoramos el inmueble, no el equipamiento." },
      { q: "¿Trabajáis fuera del área de Barcelona?", a: "Priorizamos el área metropolitana y corredor logístico catalán cuando hay demanda." },
      { q: "¿Garantizáis confidencialidad?", a: "Sí: no publicamos ni compartimos datos identificativos sin tu autorización." },
      { q: "¿Qué documentación es imprescindible?", a: "Mínimo ubicación, superficie y uso. Nota simple y contratos aceleran la revisión.", legalDraft: true },
    ],
    heroImageId: "nave-industrial-fachada",
    heroOverlay: 58,
    sectionImageId: "nave-estructura-metalica",
    sectionImageId2: "naves-logisticas-aerea",
    sectionImageOverlay: 62,
    pictogram: "naves-industriales",
  },
  {
    id: "pisos-a-reformar",
    slug: "pisos-a-reformar",
    h1: "Vende tu piso a reformar",
    seoTitle: "Vender piso a reformar en Barcelona | Radar Inversión",
    seoDescription:
      "Viviendas a reformar en Barcelona para inversores patrimoniales. Sin anuncios públicos sin permiso. Valoración orientativa, no tasación.",
    subtitle:
      "Pisos con obra pendiente o estado obsoleto: encaje con compradores que calculan reforma y salida.",
    problems: [
      "El comprador final teme sobrecostes de obra y tiempos impredecibles.",
      "Bancos financian peor viviendas en estado de ruina o sin acabados.",
      "Las visitas masivas desgastan sin filtrar quién puede ejecutar la reforma.",
      "Mostrar el piso con dirección puede adelantar vecinos o inquilinos.",
    ],
    solution:
      "Inversores patrimoniales y compradores profesionales revisan primero una ficha ciega con estado, m² y barrio aproximado.",
    requirements: [
      "Barrio o CP y planta aproximada",
      "Metros útiles y estado (a reformar integral, parcial, etc.)",
      "Comunidad, IBI y derramas conocidas",
      "Si hay inquilino, situación contractual resumida",
      "Certificado energético si existe",
    ],
    faqs: [
      { q: "¿Necesito tener proyecto de reforma?", a: "No es obligatorio, aunque ayuda a afinar la valoración orientativa." },
      { q: "¿Compráis pisos en Herencia o con cargas?", a: "Podemos revisarlo; cada caso depende de la documentación.", legalDraft: true },
      { q: "¿La valoración incluye el coste de obra?", a: "Damos un rango orientativo solo si nos facilitas alcance; no es presupuesto de constructor." },
      { q: "¿Publicáis en Idealista o Fotocasa?", a: "No sin tu permiso. Nuestro canal es discreto hacia inversores." },
      { q: "¿Cuándo se puede visitar?", a: "Cuando tú lo autorices y haya un inversor con interés serio." },
      { q: "¿Trabajáis con pisos ocupados?", a: "Sí, con información clara del estado legal y contractual.", legalDraft: true },
    ],
    heroImageId: "piso-a-reformar-obra",
    heroOverlay: 62,
    sectionImageId: "piso-a-reformar-salon",
    sectionImageOverlay: 55,
    pictogram: "pisos-a-reformar",
  },
  {
    id: "pisos-con-inquilinos",
    slug: "pisos-con-inquilinos",
    h1: "Vende tu piso con inquilino",
    seoTitle: "Vender piso alquilado con inquilino | Radar Inversión",
    seoDescription:
      "Vivienda alquilada en Barcelona: venta a inversores patrimoniales que buscan renta. Confidencial. Valoración orientativa, no vinculante.",
    subtitle:
      "Ventas con contrato en vigor: el comprador suele ser inversor, no usuario final.",
    problems: [
      "El particular busca vivienda vacía; el inversor busca renta y contrato.",
      "Anunciar con inquilino requiere tacto legal y comunicación con el arrendatario.",
      "La renta bajo mercado o desconocida genera desconfianza en portales abiertos.",
      "La dirección exacta expone al inquilino y al propietario antes de tiempo.",
    ],
    solution:
      "Presentamos renta, plazos y situación contractual a inversores acostumbrados a comprar con inquilino, en formato ficha ciega.",
    requirements: [
      "Barrio o CP",
      "Metros y antigüedad aproximada",
      "Renta mensual y fecha de revisión contractual",
      "Tipo de contrato (vivienda habitual, temporal, etc.)",
      "Comunidad e IBI",
    ],
    faqs: [
      { q: "¿Debo avisar al inquilino antes de contactaros?", a: "Recomendamos conocer tus obligaciones contractuales; te orientamos en la revisión inicial.", legalDraft: true },
      { q: "¿Qué pasa con el derecho de tanteo?", a: "Depende del arrendamiento y la normativa aplicable; lo marcamos en revisión legal.", legalDraft: true },
      { q: "¿La renta baja afecta al precio?", a: "Sí, el inversor compra flujo de caja; lo trabajamos en la valoración orientativa." },
      { q: "¿Garantizáis venta con inquilino?", a: "No. Facilitamos el encaje con inversores; el cierre depende de las partes." },
      { q: "¿Puedo vender si el contrato es antiguo?", a: "Habitual en Barcelona; necesitamos copia del contrato o resumen de condiciones.", legalDraft: true },
      { q: "¿Ofrecéis tasación oficial?", a: "No. Solo valoración orientativa con la información facilitada." },
    ],
    heroImageId: "edificio-ladrillo-balcones",
    heroOverlay: 62,
    sectionImageId: "interior-calido",
    sectionImageOverlay: 50,
    pictogram: "pisos-con-inquilinos",
  },
  {
    id: "edificios",
    slug: "edificios",
    h1: "Vende tu edificio a inversores",
    seoTitle: "Vender edificio en Barcelona | Radar Inversión",
    seoDescription:
      "Edificios residenciales o mixtos en Barcelona para inversores patrimoniales. Proceso confidencial con ficha ciega. Valoración orientativa.",
    subtitle:
      "Bloques y edificios completos: ticket alto, perfil inversor y due diligence prolongada.",
    problems: [
      "Pocos compradores particulares pueden asumir un edificio entero.",
      "Estado de fachadas, ITE y derramas afectan al tiempo de venta.",
      "Mezcla de usos o locales en planta baja complica la valoración rápida.",
      "La publicidad abierta atrae curiosos más que fondos o familias inversoras.",
    ],
    solution:
      "Acercamos el edificio a inversores patrimoniales y operadores con experiencia en rehabilitación o hold, sin datos identificativos al inicio.",
    requirements: [
      "Zona o barrio (sin dirección exacta en primer contacto)",
      "Superficie construida y número de viviendas o locales",
      "Ocupación (vacío, alquilado, mixto)",
      "Estado general y obras recientes o pendientes",
      "Documentación disponible (IBI, comunidad, ITE si existe)",
    ],
    faqs: [
      { q: "¿Vendéis edificios con inquilinos mezclados?", a: "Sí, es habitual. Necesitamos claridad sobre rentas y contratos." },
      { q: "¿La valoración incluye locales en planta baja?", a: "Sí, si forman parte del edificio en venta." },
      { q: "¿Trabajáis con promotores?", a: "En esta línea priorizamos propietarios particulares y pequeñas sociedades patrimoniales." },
      { q: "¿Cuánto tarda una operación?", a: "Los edificios suelen llevar más tiempo; no comprometemos plazos." },
      { q: "¿Ofrecéis exclusiva?", a: "Lo definimos por escrito si avanzamos juntos; no hay exclusiva automática al enviar el formulario." },
      { q: "¿Qué es una ficha ciega?", a: "Resumen anonimizado con tipo de activo, zona aproximada y datos clave, sin nombre ni dirección exacta." },
    ],
    heroImageId: "edificio-ladrillo-balcones",
    heroOverlay: 62,
    sectionImageId: "edificio-patio-rehabilitar",
    sectionImageOverlay: 55,
    pictogram: "edificios",
  },
];

export function findAssetBySlug(slug: string): AssetLandingContent | undefined {
  return ASSET_TYPES.find((a) => a.slug === slug);
}

/** Metadatos SEO exportados para tests de longitud. */
export const VENDER_SEO_PAGES = [
  VENDER_HUB,
  VENDER_BARCELONA,
  ...ASSET_TYPES.map((a) => ({
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
    path: `/vender/${a.slug}`,
  })),
];