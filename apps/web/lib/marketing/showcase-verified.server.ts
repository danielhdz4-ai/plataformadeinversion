import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import {
  loadMarketingFromFeedShowcase,
  type MarketingShowcaseOpts,
} from "@/lib/marketing/feed-showcase-marketing.server";

export type ShowcaseVerifiedRow = OpportunityCardData & { sourcePortal?: string | null };

export function dedupeShowcaseCards(cards: ShowcaseVerifiedRow[], limit: number): ShowcaseVerifiedRow[] {
  const seenPhoto = new Set<string>();
  const seenId = new Set<string>();
  const out: ShowcaseVerifiedRow[] = [];
  for (const c of cards) {
    if (seenId.has(c.id)) continue;
    const pk = c.photoUrl
      ? (() => {
          try {
            return new URL(c.photoUrl).pathname.toLowerCase();
          } catch {
            return c.photoUrl.slice(0, 120);
          }
        })()
      : null;
    if (pk && seenPhoto.has(pk)) continue;
    if (pk) seenPhoto.add(pk);
    seenId.add(c.id);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

export type LoadShowcaseOpts = MarketingShowcaseOpts;

export async function loadShowcaseVerified(opts: LoadShowcaseOpts = {}): Promise<{
  cards: ShowcaseVerifiedRow[];
  totalVerified: number;
}> {
  const { cards, totalInShowcase } = await loadMarketingFromFeedShowcase(opts);
  const limit = opts.limit ?? 12;
  return {
    cards: dedupeShowcaseCards(cards as ShowcaseVerifiedRow[], limit),
    totalVerified: totalInShowcase,
  };
}

export async function countShowcaseVerified(opts: Omit<LoadShowcaseOpts, "limit" | "orderBy">): Promise<number> {
  const { totalInShowcase } = await loadMarketingFromFeedShowcase({ ...opts, limit: 500 });
  return totalInShowcase;
}