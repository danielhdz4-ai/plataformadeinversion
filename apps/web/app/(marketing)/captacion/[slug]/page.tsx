import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import {
  CAPTURE_LANDING_SLUGS,
  captureLandingPath,
  getCaptureLanding,
} from "@/lib/marketing/capture-landings";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";

export const revalidate = 3600;

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CAPTURE_LANDING_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const config = getCaptureLanding(slug);
  if (!config) return {};
  const path = captureLandingPath(slug);
  return pageMetadata({
    title: config.metaTitle,
    description: config.metaDescription,
    path,
  });
}

export default async function CaptureLandingPage({ params }: PageProps) {
  const { slug } = await params;
  const config = getCaptureLanding(slug);
  if (!config) notFound();

  const path = captureLandingPath(slug);
  const data = await loadSeoLandingShowcase(config.showcase ?? {});
  const statsAsOf = data.generatedAt
    ? new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "UTC" }).format(
        new Date(data.generatedAt)
      )
    : null;

  return (
    <SeoCaptureLanding
      path={path}
      eyebrow={config.eyebrow}
      heroTitle={config.heroTitle}
      heroIntro={config.heroIntro}
      crumbs={[{ name: config.eyebrow, path }]}
      listingsCount={data.listingsCount}
      verifiedShowcaseCount={data.verifiedCount > 0 ? data.verifiedCount : null}
      statsAsOf={statsAsOf}
      hasStrictVerified={data.hasStrictVerified}
      heroCards={data.heroCards}
      marqueeCards={data.marqueeCards}
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      carouselLocal={data.carouselLocal}
      featured={data.featured}
      discountCarouselTitle={config.discountCarouselTitle}
      roiCarouselTitle={config.roiCarouselTitle}
      differentiator={config.differentiator}
      imageStory={config.imageStory}
      body={
        <>
          {config.prose.map((section) => (
            <CaptureProseSection key={section.h2} section={section} />
          ))}
        </>
      }
      faq={config.faq}
    />
  );
}

function CaptureProseSection({
  section,
}: {
  section: { h2: string; paragraphs?: string[]; ul?: string[] };
}) {
  return (
    <>
      <h2>{section.h2}</h2>
      {section.paragraphs?.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {section.ul?.length ? (
        <ul>
          {section.ul.map((li) => (
            <li key={li}>{li}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}