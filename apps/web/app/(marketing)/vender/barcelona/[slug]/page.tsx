import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/marketing/PageHero";
import { BarcelonaCaptureLanding } from "@/components/vender/BarcelonaCaptureLanding";
import {
  BARCELONA_CAPTURE_LANDINGS,
  barcelonaCapturePath,
  findBarcelonaCapture,
} from "@/content/vender-barcelona-capture";
import { VENDER_BARCELONA } from "@/content/vender";
import { pageMetadata } from "@/lib/seo";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return BARCELONA_CAPTURE_LANDINGS.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const landing = findBarcelonaCapture(slug);
  if (!landing) return {};
  return pageMetadata({
    title: landing.seoTitle,
    description: landing.seoDescription,
    path: barcelonaCapturePath(slug),
    absoluteTitle: true,
    ogImageId: landing.heroImageId,
  });
}

export default async function BarcelonaCapturePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const content = findBarcelonaCapture(slug);
  if (!content) notFound();

  const crumbs = [
    { name: "Vender a inversores", path: "/vender" },
    { name: "Barcelona", path: VENDER_BARCELONA.path },
    { name: content.h1, path: barcelonaCapturePath(slug) },
  ];

  return (
    <>
      <p className="ds ds-dark px-5 pt-28 sm:px-8">
        <span className="mx-auto block max-w-[1180px]">
          <Breadcrumbs items={crumbs} />
        </span>
      </p>
      <BarcelonaCaptureLanding content={content} />
    </>
  );
}