import { BANK_PROVINCE_LANDINGS } from "@/lib/marketing/pisos-banco-seo";

export type ProgrammaticProvince = {
  slug: string;
  name: string;
  ccaa: string;
  postalPrefix: string;
};

export const PROGRAMMATIC_PROVINCES: ProgrammaticProvince[] = BANK_PROVINCE_LANDINGS.map((p) => ({
  slug: p.slug,
  name: p.name,
  ccaa: p.ccaa,
  postalPrefix: p.postalPrefix,
}));

export function provinceBySlug(slug: string): ProgrammaticProvince | undefined {
  return PROGRAMMATIC_PROVINCES.find((p) => p.slug === slug);
}

export function provinceByPostalPrefix(prefix: string): ProgrammaticProvince | undefined {
  return PROGRAMMATIC_PROVINCES.find((p) => p.postalPrefix === prefix);
}

export function slugifyMunicipio(city: string): string {
  return city
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}