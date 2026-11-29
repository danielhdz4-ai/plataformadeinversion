import { Breadcrumbs } from "@/components/marketing/PageHero";
import { JsonLd } from "@/components/marketing/JsonLd";
import { VenderFormSection, VenderHubHero, VenderProcessSection, VenderTypesGrid } from "@/components/vender/VenderHubSections";
import { VENDER_HUB } from "@/content/vender";
import { LEGAL } from "@/lib/legal-config";
import { breadcrumbLd, pageMetadata, serviceLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: VENDER_HUB.seoTitle,
  description: VENDER_HUB.seoDescription,
  path: VENDER_HUB.path,
  absoluteTitle: true,
  ogImageId: "skyline-tejados",
});

export default function VenderHubPage() {
  const crumbs = [{ name: "Vender a inversores", path: VENDER_HUB.path }];
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Inicio", path: "/" }, ...crumbs]),
          serviceLd({
            name: VENDER_HUB.h1,
            description: VENDER_HUB.seoDescription,
            path: VENDER_HUB.path,
            useRealEstateAgent: Boolean(LEGAL.registry),
          }),
        ]}
      />
      <CrumbsBar crumbs={crumbs} />
      <VenderHubHero title={VENDER_HUB.h1} subtitle={VENDER_HUB.subtitle} />
      <VenderTypesGrid />
      <VenderProcessSection />
      <VenderFormSection sourcePage={VENDER_HUB.path} />
    </>
  );
}

function CrumbsBar({ crumbs }: { crumbs: { name: string; path: string }[] }) {
  return (
    <div className="ds ds-dark px-5 pt-28 sm:px-8">
      <div className="mx-auto max-w-[1180px]">
        <Breadcrumbs items={crumbs} />
      </div>
    </div>
  );
}