import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/marketing/PageHero";
import { AssetLandingTemplate } from "@/components/vender/AssetLandingTemplate";
import { ASSET_TYPES, findAssetBySlug } from "@/content/vender";
import { pageMetadata } from "@/lib/seo";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return ASSET_TYPES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const a = findAssetBySlug(slug);
  if (!a) return {};
  return pageMetadata({
    title: a.seoTitle,
    description: a.seoDescription,
    path: `/vender/${a.slug}`,
    absoluteTitle: true,
    ogImageId: a.heroImageId,
  });
}

export default async function VenderTipoPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const content = findAssetBySlug(slug);
  if (!content) notFound();
  const crumbs = [
    { name: "Vender a inversores", path: "/vender" },
    { name: content.h1, path: `/vender/${content.slug}` },
  ];
  return (
    <>
      <p className="ds ds-dark px-5 pt-28 sm:px-8">
        <span className="mx-auto block max-w-[1180px]">
          <Breadcrumbs items={crumbs} />
        </span>
      </p>
      <AssetLandingTemplate content={content} />
    </>
  );
}