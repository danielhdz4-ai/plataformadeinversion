import { absoluteUrl } from "@/lib/seo";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";

export function collectionPageLd(opts: {
  name: string;
  path: string;
  description: string;
  items: OpportunityCardData[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    isAccessibleForFree: true,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: opts.items.length,
      itemListElement: opts.items.slice(0, 12).map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(c.href || `/app/listings/${c.id}`),
        name: c.title ?? undefined,
      })),
    },
  };
}