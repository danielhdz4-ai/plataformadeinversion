import type { AssetTypeId } from "@/content/vender";
import type { ImageId } from "@/lib/images";
import type { VenderFaq } from "@/content/vender";

export type BarcelonaCaptureHeadings = {
  radar: string;
  investors: string;
  zone: string;
  priceM2: string;
  easySell: string;
  problems: string;
  process: string;
  requirements: string;
  fees: string;
  faq: string;
  contact: string;
  gallery?: string;
  gestorTeam?: string;
  testimonials?: string;
  serviceDeep?: string;
};

export const BARCELONA_SERVICE_DEEP =
  "Radar Inversión nace como plataforma de inteligencia para inversores; el servicio de captación en Barcelona es la cara humana de ese radar. Cuando nos escribes, no caes en un call center: un gestor especializado conoce el área metropolitana, coordina contigo la visita al inmueble y trabaja con el equipo de inversión y análisis para una valoración orientativa y un relato que los compradores profesionales entienden (metros, estado, €/m², obra). Si encaja, presentamos ficha ciega a inversores que ya buscan activos en Barcelona; si no encaja, te lo decimos pronto. Todo con confidencialidad y honorarios publicados.";

export const BARCELONA_SERVICE_BULLETS = [
  "Primer contacto en 24–48 h laborables (formulario o email).",
  "Visita al inmueble solo cuando tú autorizas fecha y hora.",
  "Valoración orientativa con contexto de barrio y mercado —no tasación oficial—.",
  "Equipo de inversión alineado con la misma metodología que la plataforma pública.",
  "Presentación confidencial a compradores con capital y criterio de reforma o renta.",
] as const;

export const BARCELONA_EXTRA_FAQS: VenderFaq[] = [
  {
    q: "¿Quién me atiende después del formulario?",
    a: "Un gestor especializado de captación en Barcelona y, en la valoración, apoyo del equipo de inversión de Radar Inversión para el primer análisis del inmueble.",
  },
  {
    q: "¿Qué incluye el primer análisis?",
    a: "Revisión de datos que nos facilitas, contexto de zona y €/m², encaje con demanda inversora y siguiente paso (visita, ficha ciega o no encaje). Es orientativo, no tasación hipotecaria.",
  },
  {
    q: "¿Tengo que pagar algo al contactar?",
    a: "No por contactar ni por el primer análisis orientativo. Los honorarios de venta (3.500 € + IVA) se aplican solo según condiciones escritas si cerramos operación contigo.",
  },
  {
    q: "¿Atendéis solo en catalán o también en castellano?",
    a: "En castellano y catalán, según prefieras en el formulario o en la llamada.",
  },
];

export type BarcelonaCaptureLanding = {
  slug: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  heroEyebrow: string;
  subtitle: string;
  investorFocus: string;
  radarPitch: string;
  serviceContext: string;
  visitPitch: string;
  zoneBarrios: string;
  priceM2Context: string;
  easySell: string;
  headings: BarcelonaCaptureHeadings;
  problems: string[];
  requirements: string[];
  faqs: VenderFaq[];
  defaultAsset: AssetTypeId;
  heroImageId: ImageId;
  sectionImageId?: ImageId;
};

const BASE_PATH = "/vender/barcelona";

/** Honorarios captación Barcelona (propietarios). */
export const BARCELONA_CAPTURE_HONORARIOS =
  "Honorarios por la venta del inmueble: 3.500 € más el 21 % de IVA (4.235 € en total). Un trámite claro: nos contactas, visitamos el activo si encaja y presentamos a inversores. Te lo confirmamos por escrito antes de cualquier encargo; el formulario no implica exclusiva ni cobro automático.";

export const BARCELONA_CAPTURE_PROCESS = [
  "Rellena el formulario: barrio, metros y estado. Es rápido y sin compromiso.",
  "Un gestor especializado de Radar Inversión te llama, resuelve dudas y agenda la visita cuando tú quieras.",
  "En la visita entendemos el inmueble, el precio por metro cuadrado orientativo y qué buscan los inversores en esa zona.",
  "Con tu autorización, ficha ciega a la red de inversores y acompañamiento hasta encajar comprador y cerrar la venta.",
] as const;

function sharedFaqs(): VenderFaq[] {
  return [
    {
      q: "¿Qué es Radar Inversión?",
      a: "Plataforma española de análisis para inversión inmobiliaria (datos, renta, score). En Barcelona usamos esa misma red para que propietarios vendan con más criterio que en un portal abierto.",
    },
    {
      q: "¿Garantizáis la venta?",
      a: "No. Facilitamos contacto serio con inversores y el proceso es sencillo en pasos; el cierre depende del mercado y de la due diligence.",
    },
    {
      q: "¿Publicáis mi dirección?",
      a: "No sin tu permiso. Empezamos con ficha ciega: zona, barrio aproximado y datos clave.",
    },
    {
      q: "¿Cuánto cuesta el servicio?",
      a: "3.500 € más el 21 % de IVA por la venta del inmueble si cerramos operación contigo bajo esas condiciones. Siempre por escrito antes de avanzar.",
    },
  ];
}

export const BARCELONA_CAPTURE_LANDINGS: BarcelonaCaptureLanding[] = [
  {
    slug: "inmueble-a-reformar",
    heroEyebrow: "Área de Barcelona · Inmuebles a reformar",
    h1: "¿Vender tu inmueble a reformar en Barcelona? Hazlo con inversores, no a ciegas",
    seoTitle: "Vender inmueble a reformar en Barcelona | Radar Inversión",
    seoDescription:
      "Vende tu inmueble a reformar en Barcelona con Radar Inversión: barrios del Barcelonès, precio del m² y red de inversores. Honorarios 3.500 € + IVA. Contacto y visita.",
    subtitle:
      "Desde el Eixample hasta Santa Coloma o el Baix Llobregat: si tu vivienda u otro activo necesita obra, te explicamos cómo Radar Inversión te ayuda a venderlo de forma fácil y con un gestor dedicado.",
    headings: {
      radar: "Radar Inversión, en pocas palabras",
      investors: "Quién compra a reformar en Barcelona",
      zone: "Barcelona ciudad, collado y área metropolitana",
      priceM2: "El metro cuadrado y tu inmueble a reformar",
      easySell: "Vender sin liarte: así te ayudamos",
      problems: "Lo que suele frenar la venta",
      process: "Cuatro pasos, proceso sencillo",
      requirements: "Qué nos cuentas en el contacto",
      fees: "Honorarios claros por la venta",
      faq: "Dudas habituales",
      contact: "Habla con nosotros",
    },
    radarPitch:
      "Radar Inversión cruza precios, rentas y calidad del dato en el mercado español. No somos un cartel de Idealista: somos el canal por el que propietarios en Barcelona llegan a inversores que ya piensan en reforma y salida.",
    serviceContext:
      "Te ahorramos ruido: menos visitas irrelevantes, más conversaciones con quien tiene capital. Todo con confidencialidad hasta que tú autorices más detalle.",
    investorFocus:
      "Inversores patrimoniales y compradores profesionales rastrean oportunidades a reformar en Barcelona: comparan €/m² de compra frente a mercado reformado y renta posible.",
    visitPitch:
      "El gestor prepara la visita contigo en tu barrio, revisa estado y metros, y traduce eso a un lenguaje que el inversor entiende.",
    zoneBarrios:
      "Trabajamos Barcelona capital (Gràcia, Sants, Sant Martí, Les Corts, Ciutat Vella, Sarrià…) y el entorno metropolitano: L’Hospitalet, Badalona, Santa Coloma, Sant Adrià, Cornellà, Sant Boi o municipios del Vallès y Maresme cuando el activo encaja. No hace falta que sepas «marketing inmobiliario»: indica barrio o municipio y lo contextualizamos.",
    priceM2Context:
      "En Barcelona el precio del metro cuadrado cambia mucho de un barrio a otro: un piso a reformar en zona prime no se valora igual que en periferia o en municipio vecino. En Radar Inversión usamos referencias de mercado y renta (incluido notariado y comparables) para orientar expectativas al inversor —sin sustituir una tasación oficial— y explicarte si tu precio tiene sentido para quien reforma.",
    easySell:
      "Queremos que vender sea fácil: un formulario, una llamada de un gestor especializado, una visita acordada y presentación confidencial a inversores. Tú decides el ritmo; nosotros llevamos el puente técnico y comercial. Honorarios por venta cerrada: 3.500 € + 21 % IVA, siempre confirmados por escrito antes.",
    problems: [
      "El comprador final teme la obra y pide descuentos sin calibrar el m².",
      "Portales masivos mezclan curiosos e inversores sin filtrar.",
      "Publicar la dirección en barrios densos incomoda vecinos o inquilinos.",
      "No siempre sabes si tu precio encaja con el €/m² de reformados en tu zona.",
    ],
    requirements: [
      "Barrio o municipio (ej. Poblenou, Sabadell…)",
      "Metros útiles y tipo de inmueble",
      "Estado de reforma",
      "Precio deseado orientativo si lo tienes",
      "Teléfono o email",
    ],
    faqs: [
      ...sharedFaqs(),
      { q: "¿Hace falta presupuesto de reforma?", a: "No es obligatorio; en la visita el inversor puede estimar alcance." },
    ],
    defaultAsset: "pisos-a-reformar",
    heroImageId: "piso-a-reformar-obra",
    sectionImageId: "piso-a-reformar-salon",
  },
  {
    slug: "piso-a-reformar",
    heroEyebrow: "Pisos · Barrios de Barcelona",
    h1: "Tu piso a reformar en Barcelona: del barrio al comprador inversor",
    seoTitle: "Vender piso a reformar en Barcelona | Inversores | Radar Inversión",
    seoDescription:
      "Vende tu piso a reformar en Barcelona. Contexto de barrio y €/m², inversores Radar Inversión, proceso fácil. 3.500 € + IVA por venta. Gestor y visita.",
    subtitle:
      "Cocina y baños antiguos, instalaciones viejas o estética de los años 70: en Eixample, Poble Sec o Nou Barris hay inversores buscando justo ese perfil si el precio por metro cuadrado encaja.",
    headings: {
      radar: "Qué hace Radar Inversión por ti",
      investors: "Inversores que buscan pisos a reformar",
      zone: "De qué barrios hablamos",
      priceM2: "Precio por metro cuadrado en tu barrio",
      easySell: "Venta sencilla, sin agencia ruidosa",
      problems: "Por qué cuesta vender el piso así",
      process: "Así avanzamos paso a paso",
      requirements: "Datos para el primer contacto",
      fees: "Cuánto cuesta si vendes",
      faq: "Preguntas sobre pisos en Barcelona",
      contact: "Contacta para tu piso",
    },
    radarPitch:
      "Radar Inversión es la plataforma donde inversores analizan oportunidades con datos. Tu piso a reformar entra por un carril distinto al anuncio público: ficha ciega, barrio y métricas claras.",
    serviceContext:
      "Te ayudamos a vender de forma sencilla: tú explicas el piso, nosotros encajamos demanda y coordinamos visitas con gente que reforma a menudo en Barcelona.",
    investorFocus:
      "Compradores que ya reformaron en Eixample, Sants-Montjuïc, Sant Andreu o el Besòs entienden comunidad, derramas y plazos. Buscan descuento coherente con el €/m² post-reforma de la zona.",
    visitPitch:
      "Visitamos el piso contigo, miramos planta y estado, y alineamos el relato con lo que el inversor espera pagar por m² en ese barrio.",
    zoneBarrios:
      "Pisos en Barcelona ciudad y primer cinturón: desde Dreta de l’Eixample y Vila de Gràcia hasta Trinitat Vella, el Clot o la Zona Franca; también L’Hospitalet, Badalona o Montcada cuando el comprador busca ticket menor. Cada barrio mueve el mapa del metro cuadrado: lo comentamos contigo sin tecnicismos.",
    priceM2Context:
      "El inversor compara tu €/m² «en bruto» con pisos reformados y alquileres del mismo barrio o CP. Radar Inversión aporta ese contexto con la misma lógica de datos que usa la plataforma, para que no vendas con un precio desconectado del mercado ni regales el activo.",
    easySell:
      "Proceso fácil: contacto → gestor especializado → visita → inversores. Sin obligarte a fotos profesionales el día uno. Si cierras venta con nosotros, honorarios 3.500 € + IVA (21 %), total 4.235 €, explicados por escrito de antemano.",
    problems: [
      "Visitas en cadena sin comprador con obra afinada.",
      "Bancos financian peor pisos en estado muy deteriorado.",
      "El €/m² del anuncio no convence si no se explica el potencial post-reforma.",
      "En barrios tensionados conviene no publicar la dirección al inicio.",
    ],
    requirements: ["Barrio o CP", "m² y planta", "Estado del piso", "Comunidad / derramas si las hay", "Contacto"],
    faqs: [...sharedFaqs(), { q: "¿Pisos con inquilino?", a: "Revisable caso a caso con contrato claro.", legalDraft: true }],
    defaultAsset: "pisos-a-reformar",
    heroImageId: "piso-a-reformar-salon",
    sectionImageId: "interior-calido",
  },
  {
    slug: "casa-a-reformar",
    heroEyebrow: "Casas · Vallès, Maresme y Barcelona",
    h1: "Casa a reformar en el área de Barcelona: venta discreta a quien sí reforma",
    seoTitle: "Vender casa a reformar en Barcelona | Radar Inversión",
    seoDescription:
      "Vende casa o chalet a reformar en Barcelona y área. Zona, €/m² y compradores inversores. Radar Inversión, gestor y honorarios 3.500 € + IVA.",
    subtitle:
      "Chalets, adosados y casas con mantenimiento pendiente en Sant Cugat, Mataró, Castelldefels o barrios bajos de Barcelona: otro ticket, otro comprador, mismo proceso sencillo.",
    headings: {
      radar: "Radar Inversión y tu casa",
      investors: "Compradores de casas a reformar",
      zone: "Dónde trabajamos con casas",
      priceM2: "Metro cuadrado en casa vs piso",
      easySell: "Te acompañamos hasta el comprador",
      problems: "Ventas de casa que se alargan",
      process: "Cómo funciona (simple)",
      requirements: "Qué información pedimos",
      fees: "Honorarios de venta",
      faq: "FAQ casas en Barcelona",
      contact: "Cuéntanos tu casa",
    },
    radarPitch:
      "En casas, el inversor mira parcela, estructura y €/m² construido frente a salida tras reforma. Radar Inversión presenta ese relato a quien ya opera en Cataluña, no al público general.",
    serviceContext:
      "Más superficie implica más due diligence; por eso el gestor dedica tiempo a la visita y a no quemar el activo en portales.",
    investorFocus:
      "Perfiles que prefieren casas a reformar en Vallès Occidental, Maresme o Garraf: buscan margen entre precio actual y valor tras obra o alquiler de vivienda completa.",
    visitPitch:
      "Visitamos cubiertas, instalaciones y entorno. El gestor arma la ficha para inversores que comparan €/m² y plazo de reforma fuera del núcleo urbano denso.",
    zoneBarrios:
      "Casas en Barcelona ciudad (barrios bajos, torres unifamiliares puntuales) y sobre todo área metropolitana: Sant Cugat, Esplugues, Gavà, Sitges, Mataró, Granollers o Sabadell. Cada municipio tiene un mercado de m² distinto al del piso en el Eixample.",
    priceM2Context:
      "En vivienda unifamiliar el €/m² útil no se lee igual que en piso de ciudad: cuenta parcela, estado estructural y coste de reforma integral. Te ayudamos a situar el precio frente a operaciones recientes que manejan los inversores de la red —orientativamente, no como tasación.",
    easySell:
      "Vender tu casa puede ser más fácil de lo que parece con un interlocutor único: gestor Radar Inversión, visita preparada, compradores filtrados. Honorarios al cerrar venta: 3.500 € + 21 % IVA.",
    problems: [
      "Pocas familias asumen reforma integral de casa.",
      "Obra exterior y licencias alargan venta al detalle.",
      "El €/m² del anuncio sin contexto espanta inversores serios.",
      "En urbanizaciones la confidencialidad es clave.",
    ],
    requirements: ["Municipio", "m² construidos / parcela", "Estado", "Ocupación", "Contacto"],
    faqs: [...sharedFaqs(), { q: "¿Solo chalets?", a: "También adosados y casas en régimen si el perfil es de reforma relevante." }],
    defaultAsset: "pisos-a-reformar",
    heroImageId: "edificio-patio-rehabilitar",
    sectionImageId: "suelo-vista-aerea-viviendas",
  },
  {
    slug: "local-comercial",
    heroEyebrow: "Locales · Comercio en Barcelona",
    h1: "¿Buscas vender un local en Barcelona? Inversores, barrio y €/m² comercial",
    seoTitle: "Vender local comercial en Barcelona | Radar Inversión",
    seoDescription:
      "Vende local en Barcelona. Paseo de Gràcia, barrios comerciales o eje periférico: inversores Radar Inversión, proceso fácil. 3.500 € + IVA por venta.",
    subtitle:
      "Planta baja, hostelería o comercio en Barcelona: el comprador es inversor por renta o reposicionamiento, no familia buscando piso.",
    headings: {
      radar: "Radar Inversión para tu local",
      investors: "Quién compra locales en Barcelona",
      zone: "Zonas y ejes comerciales",
      priceM2: "€/m² en local comercial",
      easySell: "Vende el local con menos fricción",
      problems: "Locales que no salen en portales residenciales",
      process: "Proceso de venta paso a paso",
      requirements: "Qué nos indicas del local",
      fees: "Honorarios si vendes",
      faq: "Dudas sobre locales",
      contact: "Formulario para tu local",
    },
    radarPitch:
      "Radar Inversión analiza inversión, no solo «metros bonitos». Tu local se explica con renta, uso y €/m² de la calle o eje comercial, no como si fuera una vivienda.",
    serviceContext:
      "Evitamos exponer el local a curiosos: ficha ciega con zona (ej. Born, Sants, Diagonal Mar) hasta que autorices más.",
    investorFocus:
      "Compradores que buscan renta en calles de paso, locales en esquina o activos con cambio de uso potencial en el área de Barcelona.",
    visitPitch:
      "Revisamos fachada, distribución, licencia y contrato si hay arrendatario. El gestor conecta con inversores que entienden €/m² comercial en esa microzona.",
    zoneBarrios:
      "Locales en Barcelona ciudad: Eixample comercial, Gràcia, Poblenou, Sants, Nou Barris, Sant Andreu; ejes como Diagonal, Gran Via o meridianos periféricos. También municipios del área cuando el local tiene lógica inversora (corners en Hospitalet, Badalona, etc.).",
    priceM2Context:
      "El €/m² de un local depende de calle, esquina, licencia y renta del contrato vigente —no del precio medio de vivienda del barrio. Te ayudamos a enmarcar el precio para inversores que comparan capitalización y €/m² de transacciones comerciales en zonas similares.",
    easySell:
      "Contactas, hablas con un gestor especializado, visitamos el local y movemos la oportunidad entre inversores. Proceso sencillo y honorarios transparentes: 3.500 € + IVA por la venta del inmueble (4.235 € total).",
    problems: [
      "Portales residenciales no traen al comprador correcto.",
      "Licencias y arrendamientos comerciales asustan al detalle.",
      "Publicar dirección afecta al arrendatario en curso.",
      "Sin contexto de €/m² comercial, el precio parece arbitrario.",
    ],
    requirements: ["Zona o calle", "m²", "Libre o alquilado", "Renta si aplica", "Contacto"],
    faqs: [...sharedFaqs(), { q: "¿Local con inquilino?", a: "Habitual para inversores si el contrato es claro." }],
    defaultAsset: "locales-comerciales",
    heroImageId: "locales-soportal",
    sectionImageId: "calle-comercial-peatonal",
  },
  {
    slug: "vender-inmueble",
    heroEyebrow: "Propietarios · Toda Barcelona",
    h1: "Necesitas vender en Barcelona: Radar Inversión, gestor y compradores reales",
    seoTitle: "Vender inmueble en Barcelona a inversores | Radar Inversión",
    seoDescription:
      "Vender inmueble en Barcelona de forma fácil. Barrio, metro cuadrado e inversores. Honorarios 3.500 € + IVA. Gestor especializado y visita.",
    subtitle:
      "Piso, casa, local u otro activo en el área de Barcelona: te explicamos qué es Radar Inversión, cómo te ayudamos a vender con sencillez y qué pagas solo si cierras con nosotros.",
    headings: {
      radar: "Así es Radar Inversión",
      investors: "La red de inversores en Barcelona",
      zone: "Barcelona y municipios del entorno",
      priceM2: "Entender el precio del metro cuadrado",
      easySell: "Vender tu inmueble de forma fácil",
      problems: "Cuándo encaja este servicio",
      process: "Tu recorrido con nosotros",
      requirements: "Empieza por aquí",
      fees: "Honorarios por venta",
      faq: "Preguntas frecuentes",
      contact: "Módulo de contacto",
    },
    radarPitch:
      "Radar Inversión combina radar de oportunidades, datos de renta y análisis para inversores. Como propietario en Barcelona accedes a ese mismo ecosistema: no vendes gritando en un portal, vendes con criterio y confidencialidad.",
    serviceContext:
      "Un gestor especializado te acompaña: llamada, visita cuando quieras, ficha ciega y negociación con compradores alineados. Fácil de entender, sin letra pequeña escondida en el primer paso.",
    investorFocus:
      "Inversores que buscan en Barcelona activos a reformar, con inquilino, locales, ticket alto o salida a medio plazo —siempre comparando precio, barrio y €/m².",
    visitPitch:
      "Preparamos la visita para que tú expliques el inmueble y nosotros traduzcamos barrio, metros y precio a un inversor que ya opera en la zona.",
    zoneBarrios:
      "Desde el centro de Barcelona (Ciutat Vella, Eixample, Les Corts…) hasta el corredor del Llobregat, Besòs, Vallès o costa del Maresme. Indica municipio y barrio; conocemos la heterogeneidad del área metropolitana y no tratamos «Barcelona» como un precio único por m².",
    priceM2Context:
      "El metro cuadrado en Barcelona no es un solo número: Eixample, Llobregat o Sant Cugat no se comparan en una frase. Radar Inversión te ayuda a situar tu precio con referencias de mercado y renta que ya usamos en la plataforma, para que la venta sea realista y atractiva para inversores —sin sustituir tasación oficial.",
    easySell:
      "Queremos que vender sea sencillo: rellenas el formulario, te llama un gestor de Radar Inversión, acordamos visita y buscamos comprador entre inversores. Honorarios por venta del inmueble: 3.500 € más el 21 % de IVA (4.235 € en total), confirmados por escrito antes de encargar.",
    problems: [
      "Portales generan visitas pero no siempre compradores con capital.",
      "No sabes si tu precio encaja con el €/m² de tu barrio.",
      "Activos a reformar o con inquilino necesitan otro perfil de comprador.",
      "Quieres discreción sin renunciar a demanda real en Barcelona.",
    ],
    requirements: ["Tipo de inmueble", "Municipio / barrio", "Estado", "Urgencia", "Contacto"],
    faqs: sharedFaqs(),
    defaultAsset: "pisos-a-reformar",
    heroImageId: "skyline-tejados",
    sectionImageId: "reunion-1",
  },
];

export function barcelonaCapturePath(slug: string) {
  return `${BASE_PATH}/${slug}`;
}

export function findBarcelonaCapture(slug: string) {
  return BARCELONA_CAPTURE_LANDINGS.find((l) => l.slug === slug);
}