import type { Guide } from "@/lib/marketing/guides";

/** Las carátulas finales se asignan en `applyBlogCovers`; aquí solo referencia lógica. */
const COVER = {
  ocupado: "/marketing/blog/pexels-ciypho-12128818.jpg",
  judicial: "/marketing/blog/pexels-eliezer-fernandes-515183518-17861146.jpg",
  noJudicial: "/marketing/blog/pexels-brayan-ramirez-1648892253-37024422.jpg",
} as const;

/** Contenido editorial largo para los tres artículos destacados del blog. */
export const FEATURED_BLOG_PATCHES: (Partial<Guide> & { slug: string })[] = [
  {
    slug: "comprar-piso-ocupado",
    publishedAt: "2026-10-07",
    coverImage: COVER.ocupado,
    seoTitle:
      "Comprar piso ocupado en España: guía para inversores (2026)",
    description:
      "Guía completa para comprar una vivienda con ocupante en España: tipos de ocupación, descuento real, plazos de desalojo, gastos legales y cómo calcular si compensa invertir.",
    intro:
      "Comprar un piso ocupado puede ofrecer un precio muy por debajo del mercado, pero el descuento solo tiene sentido si encajas el coste jurídico, el tiempo sin renta y el estado del inmueble en tu plan de inversión. Esta guía resume qué revisar antes de pujar, cómo valorar el activo con datos de mercado y cuándo conviene renunciar a la operación.",
    sections: [
      {
        h: "Por qué aparecen pisos ocupados con descuento",
        p: [
          "Bancos, servicers (Hipoges, Solvia, Altamira…) y fondos venden cartera con ocupación porque el comprador asume el riesgo de recuperar la posesión. El mercado suele descontar entre un 20 % y un 40 % respecto a un piso vacío en la misma zona, pero el porcentaje depende del tipo de ocupante y del estado del expediente.",
          "Para un inversor buy-to-let, el descuento debe cubrir: honorarios legales, meses sin alquiler, posible reforma y el coste de oportunidad del capital inmovilizado. Si el precio solo refleja el riesgo social o judicial sin margen real, la operación no es una oportunidad sino una especulación.",
        ],
      },
      {
        h: "Tipos de ocupación que más verás",
        ul: [
          "Antiguo arrendatario con contrato antiguo o situación de vulnerabilidad (mayor complejidad social y judicial).",
          "Ocupación sin título tras ejecución hipotecaria o herencia bloqueada (frecuente en cartera de banco).",
          "Intrusión o okupa sin relación contractual previa (a veces más ágil extrajudicialmente, no siempre).",
          "Usufructo o derechos de terceros inscritos: revisar nota simple antes de firmar.",
        ],
      },
      {
        h: "Due diligence antes de ofertar",
        p: [
          "Pide nota simple, IBI al día, certificado de deudas de comunidad y estado de suministros. Confirma si hay procedimiento de desahucio en curso, mediación o acuerdo firmado. Sin documentación, el precio bajo no compensa.",
        ],
        ul: [
          "Plazo estimado de recuperación según abogado (3–18 meses es habitual; cada caso es distinto).",
          "Coste orientativo: abogado, procurador, tasas y posible indemnización en mediación.",
          "Estado interior: muchas veces no hay visita; provisiona reforma por metros y fotos parciales.",
          "Comparativa de mercado en el mismo CP con Radar Inversión u otros portales para fijar renta y precio de reventa.",
        ],
      },
      {
        h: "Cómo traducir el descuento a rentabilidad",
        p: [
          "Suma al precio de compra los gastos de adquisición (ITP, notaría, registro) y una provisión de 5.000–15.000 € para legal + reforma según el caso. Resta del cálculo de rentabilidad los meses que estimas sin inquilino: si tardas 12 meses en desalojar y alquilar, pierdes un año de renta bruta.",
          "El ROI neto solo es comparable al de otras oportunidades si usas la misma fórmula: renta anual menos gastos, dividida entre capital total invertido incluyendo legal y obra.",
        ],
      },
      {
        h: "Vía judicial y extrajudicial",
        p: [
          "La vía judicial (desahucio por precario o por falta de pago, según el caso) es la más habitual en cartera bancaria. La mediación o compra con acuerdo de entrega puede acortar plazos si el ocupante colabora.",
          "Nunca compres sin previsión legal presupuestada. Un abogado especializado en desahucios debe revisar el expediente antes del arras, no después.",
        ],
      },
      {
        h: "Errores que descartan la operación",
        ul: [
          "Descuento inferior al 25 % sin visita ni informe jurídico.",
          "Deudas de comunidad o IBI superiores a 6 meses de renta esperada.",
          "Zona con stock alto y alquiler estancado: el precio de salida tras desalojo puede ser menor que lo previsto.",
          "Ocupante en situación de especial vulnerabilidad sin plan social claro: los plazos pueden alargarse.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Es legal comprar un piso ocupado en España?",
        a: "Sí. La compraventa es válida; lo que compras es la propiedad, no la tranquilidad inmediata de uso. Debes asumir el proceso de recuperación de la posesión conforme a la ley.",
      },
      {
        q: "¿Cuánto tarda un desahucio de ocupante?",
        a: "Depende del tipo de ocupación, la carga de los juzgados y si hay mediación. A efectos de inversión, usa un escenario conservador de 12 meses y uno optimista de 6.",
      },
      {
        q: "¿Puedo visitar el piso antes de comprar?",
        a: "A veces no. Valora el riesgo con fotos, catastro, visita exterior y tasación por comparables en el mismo código postal.",
      },
    ],
    related: ["comprar-piso-de-banco", "checklist-antes-de-comprar", "tasacion-judicial-subasta"],
  },
  {
    slug: "tasacion-judicial-subasta",
    publishedAt: "2026-10-04",
    coverImage: COVER.judicial,
    seoTitle:
      "Tasación judicial en subastas de vivienda: interpretar precio y descuento",
    description:
      "Qué es la tasación judicial en subastas de pisos, cómo se fija el tipo de subasta, diferencias con el valor de mercado y checklist para no confundir descuento aparente con rentabilidad real.",
    intro:
      "En las subastas judiciales el precio de salida no es el del portal de confianza: parte de una tasación pericial aprobada por el juzgado. Entender ese número, el tipo de subasta y las cargas pendientes es clave para saber si el descuento publicado es invertible.",
    sections: [
      {
        h: "Qué es la tasación judicial",
        p: [
          "Es el valor que un perito judicial atribuye al inmueble en un procedimiento de ejecución. Sirve como referencia legal para fijar el precio mínimo en la subasta y distribuir el producto entre acreedores. No tiene por qué coincidir con el precio que un inversor pagaría en el mercado libre.",
          "En Radar Inversión comparamos esa referencia con anuncios vivos y datos de Notariado en el mismo código postal para situar si el lote está por encima o por debajo del mercado.",
        ],
      },
      {
        h: "Tipo de subasta y precio de partida",
        p: [
          "El tipo de subasta indica el porcentaje del valor de tasación del que parte la primera puja (por ejemplo, 50 %, 70 % o 100 %). Una rebaja aparente del 50 % sobre tasación no implica un 50 % de descuento sobre el mercado si la tasación está inflada o desactualizada.",
        ],
        ul: [
          "Revisa en el expediente el valor de tasación, la fecha y el tipo de subasta.",
          "Comprueba si hubo subastas fallidas previas (cada fracaso suele bajar el tipo).",
          "Suma el depósito previo (porcentaje del precio de salida) a tu necesidad de liquidez.",
        ],
      },
      {
        h: "Tasación judicial vs valor de mercado vs €/m² del barrio",
        p: [
          "El mercado se mueve con transacciones recientes. Cruza la tasación con el precio medio €/m² del CP según Notariado y con pisos similares en portales. Si la tasación judicial está un 30 % por encima del mercado, un tipo al 70 % puede seguir siendo caro.",
        ],
      },
      {
        h: "Cargas, ocupación y comunidad",
        ul: [
          "Deudas preferentes que pueden subsistir tras la adjudicación según el caso.",
          "Ocupación: el adjudicatario puede asumir un proceso de lanzamiento.",
          "Comunidad y IBI: revisar si el juzgado ha reclamado cantidades en el procedimiento.",
          "Situación registral: hipotecas posteriores, usufructos o anotaciones preventivas.",
        ],
      },
      {
        h: "Proceso práctico para el inversor",
        p: [
          "Descarga el expediente en el portal de subastas del BOE, estudia la memoria de tasación y asiste a la vista si existe. Modela escenarios: adjudicación al precio de salida, reforma, meses hasta alquiler y ROI neto con ITP incluido.",
          "Si el inmueble está en ciudad con alta liquidez, un descuento moderado puede compensar un desalojo rápido. En municipios con poco stock alquilable, prioriza el test de renta antes que el descuento en papel.",
        ],
      },
    ],
    faq: [
      {
        q: "¿La tasación judicial es igual al valor de venta?",
        a: "No necesariamente. Es un valor legal-procesal. El valor de venta lo marca la oferta y la demanda actual.",
      },
      {
        q: "¿Dónde consulto subastas judiciales de viviendas?",
        a: "En el portal de subastas del BOE y en los anuncios del juzgado. Cada lote publica expediente y condiciones.",
      },
      {
        q: "¿Puedo financiar una subasta judicial con hipoteca?",
        a: "Es más difícil que en compra privada. Muchos inversores usan capital propio o puente por los plazos de adjudicación y pago.",
      },
    ],
    related: ["subastas-no-judiciales", "valoracion-notarial-vs-tasacion", "itp-por-comunidad-autonoma"],
  },
  {
    slug: "subastas-no-judiciales",
    publishedAt: "2026-10-01",
    coverImage: COVER.noJudicial,
    seoTitle:
      "Subastas no judiciales de pisos en España: notariales, AEAT y bancos",
    description:
      "Guía sobre subastas notariales, enajenación de deuda pública, Solvia, Hipoges y otras vías de compra con precio de salida: plazos, garantías y cómo comparar con una compra en portales.",
    intro:
      "No todas las subastas pasan por el juzgado. Herencias, procedimientos notariales, enajenación de activos públicos y la venta directa de cartera bancaria ofrecen otro ritmo de compra, a veces con menos competencia y otras con menos transparencia. Esta guía ordena las vías más habituales en España.",
    sections: [
      {
        h: "Subastas notariales",
        p: [
          "Suelen vincularse a herencias, contenciosos o cumplimiento de testamentos. El notario convoca a licitadores con una base y condiciones publicadas. Los plazos son cortos y la visita no siempre está permitida.",
          "Ventaja: menos congestion judicial. Riesgo: cargas ocultas y ocupación. Revisa la certificación registral antes de depositar la garantía.",
        ],
      },
      {
        h: "Enajenación pública y AEAT",
        p: [
          "Hacienda y otras administraciones venden inmuebles embargados o de titularidad pública con procedimientos propios. Cada convocatoria fija forma de pago, pliegos y estado de ocupación.",
          "El precio de salida puede ser atractivo, pero el papeleo administrativo y los plazos de adjudicación exigen liquidez y seguimiento constante.",
        ],
      },
      {
        h: "Cartera de bancos y servicers",
        p: [
          "Portales como Solvia, Hipoges, Altamira o Servihabitat publican ventas directa o subasta privada. No son judiciales: son condiciones comerciales con reserva, arras y a veces paquete de varios activos.",
          "Aquí encajan muchas operaciones con ocupación o reforma pendiente. El descuento viene con due diligence similar a la de un piso ocupado.",
        ],
        ul: [
          "Compara el precio pedido con anuncios convencionales en 500 m de radio.",
          "Pregunta por comisiones de agencia y si el precio incluye IVA o ITP.",
          "Confirma si aceptan financiación y en qué plazo exigen el cierre.",
        ],
      },
      {
        h: "Ventajas frente a la subasta judicial",
        ul: [
          "Menos concurrencia en lotes poco mediáticos.",
          "Negociación directa en algunas carteras tras varias roturas.",
          "Documentación comercial más digerible que un expediente judicial completo.",
        ],
      },
      {
        h: "Riesgos específicos",
        ul: [
          "Plazos de 5–15 días entre reserva y escritura en ofertas flash.",
          "Estados interiores desconocidos y suministros cortados.",
          "Cláusulas de venta en el estado en que se encuentra (as-is).",
        ],
      },
      {
        h: "Cómo encaja con tu estrategia",
        p: [
          "Trata estas operaciones como compras mayoristas: mismo cálculo de ROI, mismos impuestos de adquisición y mismo test de renta. Si el activo pasa los filtros de precio, estado legal y rentabilidad neta, la etiqueta subasta es solo el canal de compra.",
          "En Radar Inversión puedes cruzar oportunidades de portales con datos notariales del barrio y pasar a la calculadora de compra para alquilar en un clic.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Las subastas notariales son más rápidas que las judiciales?",
        a: "Suelen tener calendarios distintos y menos pujas, pero dependen del concurso de acreedores y del pliego notarial.",
      },
      {
        q: "¿Solvia y Hipoges son subastas?",
        a: "Son venta de cartera; algunos lotes usan formato subasta privada con fecha de cierre y mejor postor.",
      },
      {
        q: "¿Necesito un depósito como en el BOE?",
        a: "Casi siempre hay garantía o señal. El importe y la forma de consignación vienen en cada pliego o condiciones de venta.",
      },
    ],
    related: ["tasacion-judicial-subasta", "comprar-piso-ocupado", "comprar-piso-de-banco"],
  },
];

export function applyFeaturedBlogPatches(guides: Guide[]): void {
  for (const patch of FEATURED_BLOG_PATCHES) {
    const idx = guides.findIndex((g) => g.slug === patch.slug);
    if (idx < 0) continue;
    guides[idx] = { ...guides[idx]!, ...patch };
  }
}