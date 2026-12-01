import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { GUIDES, blogHref, findGuide } from "@/lib/marketing/guides";
import { pageMetadata } from "@/lib/seo";

type Params = { categoria: string; slug: string };

export function generateStaticParams(): Params[] {
  return GUIDES.map((g) => ({ categoria: g.category, slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { categoria, slug } = await params;
  const g = findGuide(categoria, slug);
  if (!g) return {};
  return pageMetadata({ title: g.seoTitle, description: g.description, path: blogHref(g) });
}

export default async function GuiaPage({ params }: { params: Promise<Params> }) {
  const { categoria, slug } = await params;
  const g = findGuide(categoria, slug);
  if (!g) notFound();
  permanentRedirect(blogHref(g));
}