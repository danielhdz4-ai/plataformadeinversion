import {
  PROGRAMMATIC_MAX_PAGES,
  PROGRAMMATIC_MIN_VERIFIED,
  PROGRAMMATIC_OVERLAP_NOINDEX,
  PROGRAMMATIC_PRICE_BANDS,
  PROGRAMMATIC_ROI_NET_MIN,
} from "@/lib/seo/programmatic/constants";
import {
  PROGRAMMATIC_PROVINCES,
  provinceBySlug,
  type ProgrammaticProvince,
} from "@/lib/seo/programmatic/provinces";
import {
  filterCards,
  getProgrammaticShowcasePool,
  overlapRatio,
  type IndexedShowcaseCard,
} from "@/lib/seo/programmatic/showcase-pool";
import { unstable_cache } from "next/cache";

export type ProgrammaticPageKind =
  | "oportunidades-provincia"
  | "oportunidades-municipio"
  | "pisos-banco-municipio"
  | "pisos-rentables-municipio"
  | "pisos-baratos-precio";

export type ProgrammaticPageRef = {
  kind: ProgrammaticPageKind;
  path: string;
  indexable: boolean;
  canonicalPath?: string;
  provincia: string;
  municipio?: string;
  priceMax?: number;
  listingIds: string[];
  verifiedCount: number;
};

function municipioPagesForProvince(
  cards: IndexedShowcaseCard[],
  prov: ProgrammaticProvince
): Map<string, IndexedShowcaseCard[]> {
  const scoped = filterCards(cards, { postalPrefix: prov.postalPrefix });
  const bySlug = new Map<string, IndexedShowcaseCard[]>();
  for (const c of scoped) {
    const list = bySlug.get(c.municipioSlug) ?? [];
    list.push(c);
    bySlug.set(c.municipioSlug, list);
  }
  return bySlug;
}

function buildCandidates(cards: IndexedShowcaseCard[]): ProgrammaticPageRef[] {
  const out: ProgrammaticPageRef[] = [];
  for (const prov of PROGRAMMATIC_PROVINCES) {
    const byMun = municipioPagesForProvince(cards, prov);
    const municipioEntries = [...byMun.entries()].filter(
      ([, list]) => list.length >= PROGRAMMATIC_MIN_VERIFIED
    );

    if (municipioEntries.length > 0) {
      const allIds = municipioEntries.flatMap(([, l]) => l.map((c) => c.listingId));
      out.push({
        kind: "oportunidades-provincia",
        path: `/oportunidades/${prov.slug}`,
        indexable: allIds.length >= PROGRAMMATIC_MIN_VERIFIED,
        provincia: prov.slug,
        listingIds: [...new Set(allIds)],
        verifiedCount: allIds.length,
      });
    }

    for (const [munSlug, list] of municipioEntries) {
      const ids = list.map((c) => c.listingId);
      const base: Omit<ProgrammaticPageRef, "kind" | "path"> = {
        indexable: ids.length >= PROGRAMMATIC_MIN_VERIFIED,
        provincia: prov.slug,
        municipio: munSlug,
        listingIds: ids,
        verifiedCount: ids.length,
      };
      const munPath = `/oportunidades/${prov.slug}/${munSlug}`;
      out.push({ kind: "oportunidades-municipio", path: munPath, ...base });

      const bankList = filterCards(list, { bankOnly: true });
      if (bankList.length >= PROGRAMMATIC_MIN_VERIFIED) {
        out.push({
          kind: "pisos-banco-municipio",
          path: `/pisos-de-banco/${prov.slug}/${munSlug}`,
          ...base,
          listingIds: bankList.map((c) => c.listingId),
          verifiedCount: bankList.length,
        });
      }

      const rentList = filterCards(list, {
        roiNetMin: PROGRAMMATIC_ROI_NET_MIN,
      });
      if (rentList.length >= PROGRAMMATIC_MIN_VERIFIED) {
        out.push({
          kind: "pisos-rentables-municipio",
          path: `/pisos-rentables/${prov.slug}/${munSlug}`,
          ...base,
          listingIds: rentList.map((c) => c.listingId),
          verifiedCount: rentList.length,
        });
      }

      for (const priceMax of PROGRAMMATIC_PRICE_BANDS) {
        const priced = filterCards(list, { priceMax });
        if (priced.length >= PROGRAMMATIC_MIN_VERIFIED) {
          out.push({
            kind: "pisos-baratos-precio",
            path: `/pisos-baratos/${prov.slug}/${munSlug}/menos-de-${priceMax}`,
            ...base,
            priceMax,
            listingIds: priced.map((c) => c.listingId),
            verifiedCount: priced.length,
          });
        }
      }
    }
  }

  const munByPath = new Map(
    out.filter((p) => p.kind === "oportunidades-municipio").map((p) => [p.path, p])
  );

  for (const page of out) {
    if (!page.indexable) continue;
    let parentIds: string[] | null = null;
    let parentPath: string | null = null;
    if (page.kind === "pisos-baratos-precio" && page.municipio) {
      parentIds = munByPath.get(`/oportunidades/${page.provincia}/${page.municipio}`)?.listingIds ?? null;
      parentPath = `/oportunidades/${page.provincia}/${page.municipio}`;
    } else if (
      (page.kind === "pisos-banco-municipio" ||
        page.kind === "pisos-rentables-municipio") &&
      page.municipio
    ) {
      parentIds = munByPath.get(`/oportunidades/${page.provincia}/${page.municipio}`)?.listingIds ?? null;
      parentPath = `/oportunidades/${page.provincia}/${page.municipio}`;
    }
    if (parentIds && parentPath) {
      const ratio = overlapRatio(page.listingIds, parentIds);
      if (ratio > PROGRAMMATIC_OVERLAP_NOINDEX) {
        page.indexable = false;
        page.canonicalPath = parentPath;
      }
    }
  }

  const indexable = out.filter((p) => p.indexable);
  indexable.sort((a, b) => b.verifiedCount - a.verifiedCount);
  const keep = new Set(indexable.slice(0, PROGRAMMATIC_MAX_PAGES).map((p) => p.path));
  for (const p of out) {
    if (p.indexable && !keep.has(p.path)) {
      p.indexable = false;
    }
  }
  return out;
}

const cachedRegistry = unstable_cache(
  async () => {
    const { cards, at } = await getProgrammaticShowcasePool();
    return { pages: buildCandidates(cards), generatedAt: at };
  },
  ["programmatic-page-registry-v1"],
  { revalidate: 86_400 }
);

export async function getProgrammaticRegistry(): Promise<{
  pages: ProgrammaticPageRef[];
  generatedAt: string;
}> {
  return cachedRegistry();
}

export async function getProgrammaticPageByPath(path: string): Promise<ProgrammaticPageRef | null> {
  const { pages } = await getProgrammaticRegistry();
  return pages.find((p) => p.path === path) ?? null;
}

/** Rutas que existen en el registro (publicables; pueden llevar noindex). */
export async function registeredProgrammaticPathSet(): Promise<Set<string>> {
  const { pages } = await getProgrammaticRegistry();
  return new Set(pages.map((p) => p.path));
}

export async function pagesForKind(kind: ProgrammaticPageKind): Promise<ProgrammaticPageRef[]> {
  const { pages } = await getProgrammaticRegistry();
  return pages.filter((p) => p.kind === kind && p.indexable);
}

export function municipioDisplayName(
  cards: IndexedShowcaseCard[],
  municipioSlug: string
): string | null {
  const hit = cards.find((c) => c.municipioSlug === municipioSlug);
  return hit?.municipioName ?? null;
}

export async function provinceHubStats(provinciaSlug: string) {
  const prov = provinceBySlug(provinciaSlug);
  if (!prov) return null;
  const { cards } = await getProgrammaticShowcasePool();
  const byMun = municipioPagesForProvince(cards, prov);
  const municipalities = [...byMun.entries()]
    .filter(([, list]) => list.length >= PROGRAMMATIC_MIN_VERIFIED)
    .map(([slug, list]) => {
      const discounts = list.map((c) => c.discountPct ?? 0).filter((d) => d > 0);
      const rois = list.map((c) => c.roiNet ?? 0).filter((r) => r > 0);
      const avgDiscount =
        discounts.length > 0 ? discounts.reduce((a, b) => a + b, 0) / discounts.length : null;
      const avgRoi = rois.length > 0 ? rois.reduce((a, b) => a + b, 0) / rois.length : null;
      const name = list[0]?.municipioName ?? slug;
      return {
        slug,
        name,
        count: list.length,
        avgDiscount,
        avgRoi,
        path: `/oportunidades/${provinciaSlug}/${slug}`,
      };
    })
    .sort((a, b) => b.count - a.count);
  return { prov, municipalities };
}