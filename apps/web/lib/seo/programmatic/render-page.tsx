import {
  ProgrammaticMunicipioLanding,
  type ProgrammaticLandingProps,
} from "@/components/marketing/ProgrammaticMunicipioLanding";
import { notFound } from "next/navigation";
import { buildProgrammaticFaq, buildProgrammaticIntro } from "@/lib/seo/programmatic/copy";
import { loadProgrammaticPageData } from "@/lib/seo/programmatic/page-data";
import {
  getProgrammaticPageByPath,
  registeredProgrammaticPathSet,
  type ProgrammaticPageKind,
} from "@/lib/seo/programmatic/registry";
import { provinceBySlug } from "@/lib/seo/programmatic/provinces";
import { getProgrammaticShowcasePool } from "@/lib/seo/programmatic/showcase-pool";

export async function renderProgrammaticPage(path: string) {
  const page = await getProgrammaticPageByPath(path);
  if (!page) notFound();
  const prov = provinceBySlug(page.provincia);
  if (!prov) notFound();

  const data = await loadProgrammaticPageData(page);
  if (!data.qualifies) notFound();

  const municipioName =
    data.municipioName ??
    (page.municipio
      ? page.municipio.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())
      : prov.name);

  const titles: Record<ProgrammaticPageKind, { title: string; hero: string; eyebrow: string }> = {
    "oportunidades-municipio": {
      eyebrow: `Oportunidades · ${prov.name}`,
      hero: `Pisos baratos y oportunidades en ${municipioName}`,
      title: `Oportunidades verificadas en ${municipioName} (${prov.name})`,
    },
    "pisos-banco-municipio": {
      eyebrow: `Pisos de banco · ${municipioName}`,
      hero: `Pisos de banco en ${municipioName}`,
      title: `Pisos de banco en ${municipioName}, ${prov.name}`,
    },
    "pisos-rentables-municipio": {
      eyebrow: `Rentabilidad · ${municipioName}`,
      hero: `Pisos rentables en ${municipioName}`,
      title: `Pisos rentables en ${municipioName} (ROI neto ≥ 5 %)`,
    },
    "pisos-baratos-precio": {
      eyebrow: `Precio · ${municipioName}`,
      hero: `Pisos en ${municipioName} por menos de ${(page.priceMax ?? 0).toLocaleString("es-ES")} €`,
      title: `Pisos baratos en ${municipioName} hasta ${(page.priceMax ?? 0).toLocaleString("es-ES")} €`,
    },
    "oportunidades-provincia": {
      eyebrow: `Oportunidades · ${prov.name}`,
      hero: `Oportunidades en ${prov.name}`,
      title: `Oportunidades inmobiliarias en ${prov.name}`,
    },
  };
  const copy = titles[page.kind];
  const bodyParagraphs = buildProgrammaticIntro({
    kind: page.kind,
    municipioName,
    provinceName: prov.name,
    stats: data.stats,
    priceMax: page.priceMax,
  });
  const faq = buildProgrammaticFaq({
    kind: page.kind,
    municipioName,
    provinceName: prov.name,
    stats: data.stats,
    priceMax: page.priceMax,
  });

  const registered = await registeredProgrammaticPathSet();
  const keepLink = (href: string) => registered.has(href);

  const { cards: pool } = await getProgrammaticShowcasePool();
  const near = pool
    .filter(
      (c) =>
        c.postalPrefix === prov.postalPrefix &&
        c.municipioSlug !== page.municipio &&
        c.municipioSlug.length > 0
    )
    .reduce((acc, c) => {
      acc.set(c.municipioSlug, c.municipioName);
      return acc;
    }, new Map<string, string>());
  const related: { href: string; title: string }[] = [...near.entries()]
    .map(([slug, name]) => ({
      href: `/oportunidades/${page.provincia}/${slug}`,
      title: name,
    }))
    .filter((l) => keepLink(l.href))
    .slice(0, 4);
  const hubHref = `/oportunidades/${page.provincia}`;
  if (keepLink(hubHref)) {
    related.push({ href: hubHref, title: `Hub ${prov.name}` });
  }
  if (page.kind !== "pisos-banco-municipio" && page.municipio) {
    const href = `/pisos-de-banco/${page.provincia}/${page.municipio}`;
    if (keepLink(href)) {
      related.push({ href, title: "Pisos de banco" });
    }
  }
  if (page.kind !== "pisos-rentables-municipio" && page.municipio) {
    const href = `/pisos-rentables/${page.provincia}/${page.municipio}`;
    if (keepLink(href)) {
      related.push({ href, title: "Pisos rentables" });
    }
  }
  if (page.kind !== "pisos-baratos-precio" && page.municipio) {
    for (const priceMax of [100_000, 150_000, 200_000] as const) {
      const href = `/pisos-baratos/${page.provincia}/${page.municipio}/menos-de-${priceMax}`;
      if (!keepLink(href)) continue;
      const bandPage = await getProgrammaticPageByPath(href);
      if (!bandPage) continue;
      const bandData = await loadProgrammaticPageData(bandPage);
      if (!bandData.qualifies) continue;
      related.push({
        href,
        title: `Menos de ${priceMax.toLocaleString("es-ES")} €`,
      });
      break;
    }
  }

  const props: ProgrammaticLandingProps = {
    path,
    title: copy.title,
    description: bodyParagraphs[0] ?? copy.hero,
    eyebrow: copy.eyebrow,
    heroTitle: copy.hero,
    heroIntro: bodyParagraphs[0] ?? copy.hero,
    crumbs: (() => {
      const c = [
        { name: "Oportunidades", path: "/oportunidades" },
        { name: prov.name, path: `/oportunidades/${page.provincia}` },
      ];
      if (page.municipio) c.push({ name: municipioName, path });
      return c;
    })(),
    stats: data.stats,
    openCards: data.openCards,
    lockedCount: data.lockedCount,
    bodyParagraphs: bodyParagraphs.slice(1),
    faq,
    related,
    indexable: page.indexable,
    canonicalPath: page.canonicalPath,
  };

  return <ProgrammaticMunicipioLanding {...props} />;
}