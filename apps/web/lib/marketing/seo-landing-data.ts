import { getListingsCount } from "@/lib/marketing/snapshot";
import { loadShowcaseVerified } from "@/lib/marketing/showcase-verified.server";

export async function loadSeoLandingShowcase(opts?: {
  bankOnly?: boolean;
  ccaa?: string;
  cityIlike?: string;
  postalPrefix?: string;
}) {
  const [catalogCount, discountPack, roiPack] = await Promise.all([
    getListingsCount(),
    loadShowcaseVerified({
      ...opts,
      limit: 12,
      orderBy: "discount",
      bankOnly: opts?.bankOnly,
    }),
    loadShowcaseVerified({
      ...opts,
      limit: 12,
      orderBy: "score",
      bankOnly: opts?.bankOnly,
    }),
  ]);
  const heroCards = discountPack.cards.slice(0, 3);
  const merged = [...discountPack.cards, ...roiPack.cards];
  return {
    listingsCount: catalogCount,
    verifiedCount: Math.max(discountPack.totalVerified, roiPack.totalVerified),
    heroCards,
    carouselDiscount: discountPack.cards,
    carouselRoi: roiPack.cards,
    featured: merged[0],
    generatedAt: new Date().toISOString(),
  };
}