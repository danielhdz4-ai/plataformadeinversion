import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { loadOpportunities, getListingsCount } from "@/lib/marketing/snapshot";
import { loadShowcaseVerified } from "@/lib/marketing/showcase-verified.server";

const CAROUSEL_LIMIT = 14;
const MARQUEE_TARGET = 22;

function mergeCards(
  primary: OpportunityCardData[],
  backfill: OpportunityCardData[],
  limit: number
): OpportunityCardData[] {
  const seen = new Set<string>();
  const seenPhoto = new Set<string>();
  const out: OpportunityCardData[] = [];
  const push = (c: OpportunityCardData) => {
    if (seen.has(c.id)) return;
    const pk = c.photoUrl?.split("?")[0] ?? c.id;
    if (seenPhoto.has(pk)) return;
    seen.add(c.id);
    seenPhoto.add(pk);
    out.push(c);
  };
  for (const c of primary) {
    push(c);
    if (out.length >= limit) return out;
  }
  for (const c of backfill) {
    push(c);
    if (out.length >= limit) return out;
  }
  return out;
}

export type SeoLandingShowcase = {
  listingsCount: number | null;
  verifiedCount: number;
  heroCards: OpportunityCardData[];
  carouselDiscount: OpportunityCardData[];
  carouselRoi: OpportunityCardData[];
  carouselLocal?: OpportunityCardData[];
  marqueeCards: OpportunityCardData[];
  featured?: OpportunityCardData;
  generatedAt: string;
  hasStrictVerified: boolean;
};

export async function loadSeoLandingShowcase(opts?: {
  bankOnly?: boolean;
  ccaa?: string;
  cityIlike?: string;
  postalPrefix?: string;
}): Promise<SeoLandingShowcase> {
  const region = !!(opts?.postalPrefix || opts?.ccaa || opts?.cityIlike);

  const [
    catalogCount,
    nationalDiscount,
    nationalScore,
    nationalFeed,
    bankDiscount,
    bankRoi,
    regionalDiscount,
    regionalRoi,
    nationalVerifiedDiscount,
    nationalVerifiedRoi,
  ] = await Promise.all([
    getListingsCount(),
    loadOpportunities({ limit: 32, perCity: 3, orderBy: "discount", priceMax: 600_000 }),
    loadOpportunities({ limit: 32, perCity: 3, orderBy: "score", priceMax: 600_000 }),
    loadOpportunities({ limit: MARQUEE_TARGET, perCity: 2, orderBy: "score", priceMax: 400_000 }),
    opts?.bankOnly
      ? loadShowcaseVerified({ ...opts, limit: CAROUSEL_LIMIT, orderBy: "discount", bankOnly: true })
      : Promise.resolve({ cards: [], totalVerified: 0 }),
    opts?.bankOnly
      ? loadShowcaseVerified({ ...opts, limit: CAROUSEL_LIMIT, orderBy: "score", bankOnly: true })
      : Promise.resolve({ cards: [], totalVerified: 0 }),
    region
      ? loadShowcaseVerified({ ...opts, limit: CAROUSEL_LIMIT, orderBy: "discount", bankOnly: false })
      : Promise.resolve({ cards: [], totalVerified: 0 }),
    region
      ? loadShowcaseVerified({ ...opts, limit: CAROUSEL_LIMIT, orderBy: "score", bankOnly: false })
      : Promise.resolve({ cards: [], totalVerified: 0 }),
    loadShowcaseVerified({
      limit: CAROUSEL_LIMIT,
      orderBy: "discount",
      bankOnly: Boolean(opts?.bankOnly && !region),
    }),
    loadShowcaseVerified({
      limit: CAROUSEL_LIMIT,
      orderBy: "score",
      bankOnly: Boolean(opts?.bankOnly && !region),
    }),
  ]);

  const primaryDiscount =
    opts?.bankOnly && region
      ? mergeCards(bankDiscount.cards, regionalDiscount.cards, CAROUSEL_LIMIT)
      : opts?.bankOnly
        ? bankDiscount.cards
        : nationalVerifiedDiscount.cards;

  const primaryRoi =
    opts?.bankOnly && region
      ? mergeCards(bankRoi.cards, regionalRoi.cards, CAROUSEL_LIMIT)
      : opts?.bankOnly
        ? bankRoi.cards
        : nationalVerifiedRoi.cards;

  const carouselDiscount = mergeCards(primaryDiscount, nationalDiscount, CAROUSEL_LIMIT);
  const carouselRoi = mergeCards(primaryRoi, nationalScore, CAROUSEL_LIMIT);

  const carouselLocal =
    region && regionalRoi.cards.length >= 4
      ? mergeCards(regionalRoi.cards, regionalDiscount.cards, CAROUSEL_LIMIT)
      : undefined;

  const marqueeCards = mergeCards(
    [...carouselDiscount, ...carouselRoi],
    nationalFeed,
    MARQUEE_TARGET
  );

  const verifiedCount = Math.max(
    bankDiscount.totalVerified,
    bankRoi.totalVerified,
    regionalDiscount.totalVerified,
    regionalRoi.totalVerified,
    nationalVerifiedDiscount.totalVerified
  );

  return {
    listingsCount: catalogCount,
    verifiedCount,
    heroCards: marqueeCards.slice(0, 3),
    carouselDiscount,
    carouselRoi,
    carouselLocal,
    marqueeCards,
    featured: carouselDiscount[0] ?? carouselRoi[0],
    generatedAt: new Date().toISOString(),
    hasStrictVerified: verifiedCount > 0,
  };
}