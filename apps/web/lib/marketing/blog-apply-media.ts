import {
  BLOG_COVER_BY_SLUG,
  BLOG_INLINE_BY_SLUG,
} from "@/lib/marketing/blog-cover-images";
import type { Guide } from "@/lib/marketing/guides";

export function applyBlogCovers(guides: Guide[]): void {
  for (const g of guides) {
    const cover = BLOG_COVER_BY_SLUG[g.slug];
    if (cover) g.coverImage = cover;
  }
}

export function assignInlineImagesToGuides(guides: Guide[]): void {
  for (const g of guides) {
    const inline = BLOG_INLINE_BY_SLUG[g.slug];
    if (!inline || g.sections.length < 2) continue;
    const sec = g.sections[1];
    if (sec && !sec.image) sec.image = inline;
  }
}