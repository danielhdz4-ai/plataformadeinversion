import type { Metadata } from "next";
import { buildProgrammaticIntro } from "@/lib/seo/programmatic/copy";
import { loadProgrammaticPageData } from "@/lib/seo/programmatic/page-data";
import { getProgrammaticPageByPath } from "@/lib/seo/programmatic/registry";
import { provinceBySlug } from "@/lib/seo/programmatic/provinces";
import { programmaticMetadata } from "@/lib/seo/programmatic/metadata";

export async function metadataForProgrammaticPath(path: string): Promise<Metadata> {
  const page = await getProgrammaticPageByPath(path);
  const prov = page ? provinceBySlug(page.provincia) : undefined;
  if (!page || !prov) return {};
  const data = await loadProgrammaticPageData(page);
  const municipioName =
    data.municipioName ??
    (page.municipio
      ? page.municipio.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())
      : prov.name);
  const titles: Record<string, string> = {
    "oportunidades-municipio": `Oportunidades en ${municipioName} (${prov.name})`,
    "pisos-banco-municipio": `Pisos de banco en ${municipioName}, ${prov.name}`,
    "pisos-rentables-municipio": `Pisos rentables en ${municipioName}`,
    "pisos-baratos-precio": `Pisos baratos en ${municipioName} hasta ${(page.priceMax ?? 0).toLocaleString("es-ES")} €`,
  };
  const intro = buildProgrammaticIntro({
    kind: page.kind,
    municipioName,
    provinceName: prov.name,
    stats: data.stats,
    priceMax: page.priceMax,
  })[0];
  return programmaticMetadata({
    title: titles[page.kind] ?? municipioName,
    description: intro ?? `Datos verificados del radar en ${municipioName}.`,
    path,
    indexable: page.indexable,
    canonicalPath: page.canonicalPath,
  });
}