export type BankProvinceLanding = {
  slug: string;
  name: string;
  ccaa: string;
  postalPrefix: string;
  citySample: string;
};

export const BANK_PROVINCE_LANDINGS: BankProvinceLanding[] = [
  { slug: "valencia", name: "Valencia", ccaa: "Comunitat Valenciana", postalPrefix: "46", citySample: "València" },
  { slug: "madrid", name: "Madrid", ccaa: "Comunidad de Madrid", postalPrefix: "28", citySample: "Madrid" },
  { slug: "barcelona", name: "Barcelona", ccaa: "Catalunya", postalPrefix: "08", citySample: "Barcelona" },
  { slug: "sevilla", name: "Sevilla", ccaa: "Andalucía", postalPrefix: "41", citySample: "Sevilla" },
  { slug: "malaga", name: "Málaga", ccaa: "Andalucía", postalPrefix: "29", citySample: "Málaga" },
  { slug: "zaragoza", name: "Zaragoza", ccaa: "Aragón", postalPrefix: "50", citySample: "Zaragoza" },
];

export function bankProvinceBySlug(slug: string): BankProvinceLanding | undefined {
  return BANK_PROVINCE_LANDINGS.find((p) => p.slug === slug);
}