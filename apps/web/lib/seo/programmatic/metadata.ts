import { absoluteUrl, pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export function programmaticMetadata(p: {
  title: string;
  description: string;
  path: string;
  indexable: boolean;
  canonicalPath?: string;
}): Metadata {
  const meta = pageMetadata({
    title: p.title,
    description: p.description,
    path: p.canonicalPath ?? p.path,
    noindex: !p.indexable,
    follow: true,
  });
  if (p.canonicalPath && p.canonicalPath !== p.path) {
    return {
      ...meta,
      alternates: { canonical: absoluteUrl(p.canonicalPath) },
      robots: { index: false, follow: true },
    };
  }
  return meta;
}