/**
 * Datos del titular del sitio. Se rellenan por variables de entorno para no
 * publicar datos inventados: lo que falte se muestra como pendiente.
 */
export const LEGAL = {
  brand: "Radar Inversión",
  domain: "radarinversion.com",
  owner: process.env.NEXT_PUBLIC_LEGAL_OWNER?.trim() || null,
  taxId: process.env.NEXT_PUBLIC_LEGAL_TAX_ID?.trim() || null,
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS?.trim() || null,
  registry: process.env.NEXT_PUBLIC_LEGAL_REGISTRY?.trim() || null,
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "administracioninmoalia@gmail.com",
  honorariosCopy: process.env.NEXT_PUBLIC_HONORARIOS_COPY?.trim() || null,
  updated: "29 de noviembre de 2026",
} as const;

/** Aviso en formularios y landings de captación de propietarios. */
export const VALUATION_NOTICE =
  "Valoración orientativa, no vinculante y no es una tasación oficial.";

export const HONORARIOS_FALLBACK =
  "Te informamos por escrito de las condiciones antes de cualquier encargo.";

export const RISK_NOTICE =
  "Radar Inversión ofrece información y estimaciones basadas en datos públicos. No es asesoramiento financiero ni de inversión. Rentabilidades pasadas o estimadas no garantizan resultados futuros.";
