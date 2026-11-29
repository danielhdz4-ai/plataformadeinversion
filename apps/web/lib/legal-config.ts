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
  updated: "29 de noviembre de 2026",
} as const;

export const RISK_NOTICE =
  "Radar Inversión ofrece información y estimaciones basadas en datos públicos. No es asesoramiento financiero ni de inversión. Rentabilidades pasadas o estimadas no garantizan resultados futuros.";
