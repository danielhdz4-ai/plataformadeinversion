import type { ImageId } from "@/lib/images";

type StoryBlock = {
  title: string;
  paragraphs: string[];
  imageId: ImageId;
};

export const SEO_DEFAULT_PRODUCT_SHOTS = [
  {
    src: "/img/edificio-moderno.webp",
    alt: "Bloque residencial moderno con balcones, tipo inventario del radar",
    caption: "El escaparate agrupa viviendas con foto real, precio, descuento y ROI neto en la misma tarjeta.",
  },
  {
    src: "/img/skyline-tejados.webp",
    alt: "Panorámica de tejados urbanos al atardecer",
    caption: "Escanea por código postal o polígono y prioriza oportunidades por score, no por patrocinio.",
  },
] as const;

/** PR-B: ≥12 imágenes editoriales por landing (productShots + imageStory). */
export const SEO_EXTENDED_PRODUCT_SHOTS = [
  ...SEO_DEFAULT_PRODUCT_SHOTS,
  {
    src: "/img/fachada-beige.webp",
    alt: "Fachada alta de bloque de viviendas en tonos beige con balcones",
    caption: "Valoración por código postal y comparables antes de mostrar un descuento en hero.",
  },
  {
    src: "/img/interior-claro.webp",
    alt: "Piso vacío y luminoso con suelo de madera",
    caption: "La renta se contrasta con alquileres recientes, no con reglas fijas de rentabilidad.",
  },
  {
    src: "/img/interior-calido.webp",
    alt: "Salón cálido con ventanal y luz natural",
    caption: "ROI neto con ITP, cierre y vacíos: misma fórmula en web y app.",
  },
  {
    src: "/img/bloques-arbolado.webp",
    alt: "Bloques residenciales con arbolado",
    caption: "Cobertura nacional: diversificamos tarjetas por ciudad para evitar sesgo capitalino.",
  },
  {
    src: "/img/edificio-ladrillo-balcones.webp",
    alt: "Fachada de ladrillo con balcones",
    caption: "Stock de servicers y particulares en un solo ranking comparable.",
  },
  {
    src: "/img/piso-a-reformar-salon.webp",
    alt: "Salón sin acabados, piso a reformar",
    caption: "Reforma y flipping: usa la calculadora con coste de obra conservador.",
  },
  {
    src: "/img/torre-oscura.webp",
    alt: "Torre residencial bajo cielo oscuro",
    caption: "Score explicable: cada componente tiene peso publicado en metodología.",
  },
  {
    src: "/img/reunion-1.webp",
    alt: "Apretón de manos en reunión profesional",
    caption: "Datos para priorizar visitas; la decisión final con tus asesores.",
  },
  {
    src: "/img/suelo-urbanizacion-atardecer.webp",
    alt: "Suelo en urbanización al atardecer",
    caption: "Contexto urbanístico: contrasta siempre en visita y con gestoría.",
  },
  {
    src: "/img/calle-comercial-peatonal.webp",
    alt: "Calle comercial peatonal",
    caption: "Demanda de alquiler: INE y comparables cuando hay muestra.",
  },
] as const;

export const CALCULATOR_STORY: StoryBlock[] = [
  {
    title: "ITP y coste real de compra",
    paragraphs: [
      "Selecciona comunidad autónoma y tramo de precio: la calculadora aplica el ITP vigente y suma notaría, registro y gestoría orientativos.",
      "Así evitas comparar una rentabilidad bruta de folleto con una entrada de caja distinta en cada provincia.",
    ],
    imageId: "interior-claro",
  },
  {
    title: "Hipoteca y cash flow",
    paragraphs: [
      "Introduce LTV, plazo e interés. Verás cuota mensual, cash flow después de gastos y ROI sobre capital propio.",
      "Si el cash flow es negativo con el tipo actual, el apalancamiento no «arregla» la operación: solo cambia el riesgo.",
    ],
    imageId: "reunion-2",
  },
  {
    title: "Misma lógica que el escaparate",
    paragraphs: [
      "Los ROI de las tarjetas usan estos supuestos. Cuando el launch gate está activo, ocultamos rentas sin comparables fiables del top público.",
    ],
    imageId: "edificio-moderno",
  },
];

export const MARKET_GUIDE_STORY: StoryBlock[] = [
  {
    title: "Valoración antes que titular",
    paragraphs: [
      "Comparamos el precio del anuncio con una banda de valoración construida con notariado del código postal y ventas comparables cuando hay muestra.",
      "El porcentaje de descuento solo lleva el sello «verificado» si la confianza es A o B; si no, lo verás como estimación en la ficha privada.",
    ],
    imageId: "fachada-beige",
  },
  {
    title: "Renta que aguanta un stress test",
    paragraphs: [
      "La renta no sale de dividir precio entre un 7,8 % bruto. Usamos alquileres recientes del entorno o referencias SERPAVI municipales cuando aplican.",
      "El ROI neto descuenta ITP, gastos de cierre y una provisión por vacíos para que puedas comparar ciudades con la misma regla.",
    ],
    imageId: "interior-claro",
  },
  {
    title: "Del ranking a la visita",
    paragraphs: [
      "Las landings muestran una muestra viva del radar. Al registrarte puedes guardar favoritos, lanzar escáneres y abrir la ficha con desglose del score.",
    ],
    imageId: "bloques-arbolado",
  },
];

export const PLATFORM_STORY: StoryBlock[] = [
  {
    title: "Un radar, muchas fuentes",
    paragraphs: [
      "Inventario de portales mayoritarios y servicers, geocodificado y depurado: sin garajes camuflados, sin precios redondos repetidos y sin fotos placeholder.",
    ],
    imageId: "torre-oscura",
  },
  {
    title: "Score explicable, no caja negra",
    paragraphs: [
      "Cada punto del score tiene peso documentado: descuento frente a valoración, ROI bruto y neto, antigüedad del anuncio y calidad de la renta.",
    ],
    imageId: "reunion-1",
  },
  {
    title: "Planes que escalan contigo",
    paragraphs: [
      "Gratis para explorar; Starter y Plus para escáner ilimitado, alertas por email y exportaciones. Sin permanencia ni promesas de rentabilidad garantizada.",
    ],
    imageId: "edificio-moderno",
  },
];

export const BANK_LANDING_STORY: StoryBlock[] = [
  {
    title: "Activos de servicers, no subastas caóticas",
    paragraphs: [
      "Hipoges, Solvia, Altamira y Servihabitat publican stock en portales convencionales. Los reunimos con la misma taxonomía que el resto del radar para comparar precio, renta y valoración en un solo sitio.",
      "Filtramos garajes, locales y precios placeholder antes de mostrar una tarjeta en esta landing.",
    ],
    imageId: "edificio-ladrillo-balcones",
  },
  {
    title: "Descuento verificado, no titular llamativo",
    paragraphs: [
      "Solo mostramos el badge de descuento cuando la valoración tiene confianza A o B y la muestra notarial es suficiente. Si el anuncio exagera, no entra en el carrusel.",
      "El ROI neto usa gastos de cierre, ITP y provisión de vacíos — la misma calculadora que en la app.",
    ],
    imageId: "interior-calido",
  },
  {
    title: "Empieza gratis y profundiza en la ficha",
    paragraphs: [
      "Regístrate sin tarjeta, guarda favoritos y lanza un escáner al mes. En plan Plus desbloqueas alertas, PDF y fichas completas con comparables de alquiler.",
    ],
    imageId: "piso-a-reformar-salon",
  },
];