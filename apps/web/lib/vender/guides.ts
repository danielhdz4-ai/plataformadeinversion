export type VenderGuide = {
  slug: string;
  title: string;
  description: string;
  status: "draft" | "reviewed";
  body: string[];
  faqs?: { q: string; a: string }[];
  relatedAsset?: string;
};

export const VENDER_GUIDES: VenderGuide[] = [
  {
    slug: "como-vender-un-solar",
    title: "Cómo vender un solar a inversores",
    description: "Guía borrador sobre venta discreta de suelo urbano. No sustituye asesoramiento legal ni tasación oficial.",
    status: "draft",
    relatedAsset: "/vender/solares",
    body: [
      "Vender un solar no es igual que vender una vivienda terminada. El comprador inversor mira urbanismo, plazos y riesgo de tramitación, no solo el precio por metro cuadrado.",
      "Muchos propietarios prefieren no publicar la parcela en portales masivos: aparecen curiosos, tiempos se alargan y la negociación se complica si el planeamiento no está cerrado.",
      "En Radar Inversión encaja un flujo confidencial: recogemos datos técnicos, damos una valoración orientativa y, si lo autorizas, mostramos una ficha ciega sin dirección exacta a inversores patrimoniales.",
      "<!-- REVISIÓN LEGAL PENDIENTE --> La calificación urbanística y las cargas deben revisarse con un profesional antes de comprometer plazos o condiciones con un tercero.",
      "Si tienes documentación (nota simple, proyecto previo, informe urbanístico), el primer contacto será más útil. Si no, podemos empezar con ubicación aproximada, superficie y uso previsto.",
    ],
    faqs: [
      { q: "¿Cuánto tarda una venta de solar?", a: "No hay plazo garantizado. Depende del encaje con inversores y de la documentación disponible." },
      { q: "¿Publicáis mi solar?", a: "No sin tu permiso expreso." },
    ],
  },
  {
    slug: "como-vender-un-local-comercial",
    title: "Cómo vender un local comercial",
    description: "Orientaciones para locales con o sin actividad. Borrador.",
    status: "draft",
    relatedAsset: "/vender/locales-comerciales",
    body: [
      "El local comercial suele necesitar un comprador inversor: alguien que valore renta, uso y licencias más que la vivienda para uso propio.",
      "Los portales abiertos mezclan compradores residenciales y generan visitas poco cualificadas cuando hay contrato de arrendamiento o licencia pendiente.",
      "Trabajamos con datos de renta, uso y situación contractual en un primer filtro. La dirección exacta solo se comparte cuando tú lo autorizas.",
      "<!-- REVISIÓN LEGAL PENDIENTE --> Revisa contratos de arrendamiento y licencias de actividad antes de comprometer condiciones al mercado.",
    ],
  },
  {
    slug: "como-vender-una-nave-industrial",
    title: "Cómo vender una nave industrial",
    description: "Guía breve para naves y locales logísticos. Borrador.",
    status: "draft",
    relatedAsset: "/vender/naves-industriales",
    body: [
      "Las naves requieren comprender uso, licencias y posible contaminación o cargas técnicas. El comprador particular casi nunca es el perfil adecuado.",
      "Presentamos el activo a inversores que ya operan en logística o polígonos industriales, con información progresiva y ficha ciega inicial.",
      "La valoración que damos es orientativa; no sustituye a tasación ni a due diligence técnica del comprador.",
    ],
  },
  {
    slug: "como-vender-un-piso-a-reformar",
    title: "Cómo vender un piso a reformar",
    description: "Venta discreta de viviendas en obra o estado obsoleto. Borrador.",
    status: "draft",
    relatedAsset: "/vender/pisos-a-reformar",
    body: [
      "Un piso a reformar asusta al comprador final por sobrecostes y tiempos. El inversor profesional, en cambio, calcula obra y salida.",
      "Filtrar visitas masivas ahorra desgaste: primero compartimos estado, metros y barrio aproximado, sin anunciar dirección.",
      "Si conoces el alcance de obra (integral, cocina y baño, etc.), ayuda a afinar la valoración orientativa. No es un presupuesto de constructor.",
    ],
  },
  {
    slug: "como-vender-un-piso-con-inquilino",
    title: "Cómo vender un piso con inquilino",
    description: "Venta con contrato en vigor orientada a compradores inversores. Borrador.",
    status: "draft",
    relatedAsset: "/vender/pisos-con-inquilinos",
    body: [
      "Con inquilino, el comprador habitual suele descartar la operación. El inversor compra flujo de caja y contractualidad.",
      "Necesitamos claridad sobre renta, revisiones y tipo de contrato. La comunicación con el arrendatario exige tacto.",
      "<!-- REVISIÓN LEGAL PENDIENTE --> Conoce tus obligaciones de comunicación al inquilino y posibles derechos de adquisición antes de anunciar la venta.",
    ],
  },
  {
    slug: "documentacion-para-vender-un-inmueble",
    title: "Qué documentación necesito para vender un inmueble",
    description: "Checklist genérico para preparar una venta. Borrador sin validez legal.",
    status: "draft",
    body: [
      "La documentación depende del tipo de activo. Como mínimo útil: ubicación, superficie, estado, cargas conocidas y situación de arrendamiento si la hay.",
      "Nota simple catastral, certificado energético cuando aplica, contratos de arrendamiento y licencias de actividad aceleran la revisión.",
      "<!-- REVISIÓN LEGAL PENDIENTE --> Cada operación puede requerir documentación adicional; un abogado o gestor debe validar tu caso.",
      "Envía el formulario de captación con lo que tengas: podemos orientar qué falta sin publicar datos identificativos.",
    ],
  },
  {
    slug: "como-se-valora-un-activo-para-inversores",
    title: "Cómo se valora un activo para inversores",
    description: "Qué significa nuestra valoración orientativa. Borrador.",
    status: "draft",
    body: [
      "La valoración orientativa resume información que nos facilitas y referencias de mercado. No es tasación oficial ni vinculante.",
      "Un inversor suele mirar renta, coste de obra, plazos, riesgo urbanístico y salida. Cada perfil pondera distinto.",
      "No garantizamos precio de venta ni plazo. Nuestro papel es encaje confidencial con compradores patrimoniales cualificados.",
    ],
  },
  {
    slug: "que-es-una-ficha-ciega",
    title: "Qué es una ficha ciega y por qué protege tu confidencialidad",
    description: "Resumen anonimizado para inversores sin datos personales.",
    status: "draft",
    body: [
      "Una ficha ciega describe tipo de activo, zona aproximada, superficie, estado y situación contractual resumida.",
      "No incluye nombre del propietario, teléfono ni dirección exacta hasta que autorizas un paso siguiente.",
      "Puedes autorizar la ficha ciega en el formulario de captación. Sin ese consentimiento, no presentamos el inmueble a la red.",
    ],
  },
];

export function findVenderGuide(slug: string) {
  return VENDER_GUIDES.find((g) => g.slug === slug);
}