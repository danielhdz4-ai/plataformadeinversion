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