export type VenderGuide = {
  slug: string;
  title: string;
  description: string;
  status: "draft" | "reviewed";
  body: string[];
  relatedAsset?: string;
};

export const VENDER_GUIDES: VenderGuide[] = [
  {
    slug: "como-vender-un-solar",
    title: "Cómo vender un solar a inversores",
    description: "Orientaciones generales sobre suelo urbano y presentación confidencial. Borrador sujeto a revisión.",
    status: "draft",
    relatedAsset: "/vender/solares",
    body: [
      "Vender un solar suele implicar más tramitación que vender una vivienda terminada. Los inversores valoran urbanismo, edificabilidad y plazos.",
      "<!-- REVISIÓN LEGAL PENDIENTE --> La calificación del suelo y las cargas deben revisarse con un profesional antes de firmar cualquier encargo.",
      "En Radar Inversión trabajamos con ficha ciega: zona aproximada y datos técnicos sin revelar dirección exacta hasta que el propietario lo autorice.",
    ],
  },
  {
    slug: "como-vender-un-local-comercial",
    title: "Cómo vender un local comercial",
    description: "Guía breve para locales con o sin inquilino. Borrador.",
    status: "draft",
    relatedAsset: "/vender/locales-comerciales",
    body: [
      "Los locales requieren compradores con criterio de renta o reposicionamiento, no solo precio de cierre.",
      "<!-- REVISIÓN LEGAL PENDIENTE --> Revisa licencias de actividad y contratos de arrendamiento antes de anunciar condiciones al mercado.",
    ],
  },
  {
    slug: "que-es-una-ficha-ciega",
    title: "Qué es una ficha ciega",
    description: "Resumen anonimizado para inversores sin datos personales del propietario.",
    status: "draft",
    body: [
      "Una ficha ciega describe el tipo de activo, la zona aproximada y datos técnicos sin nombre, teléfono ni dirección exacta.",
      "Protege la confidencialidad del propietario mientras filtra inversores con interés real.",
    ],
  },
];

export function findVenderGuide(slug: string) {
  return VENDER_GUIDES.find((g) => g.slug === slug);
}