import type { Metadata } from "next";
import { metadataForProgrammaticPath } from "@/lib/seo/programmatic/metadata-for-path";
import { pagesForKind } from "@/lib/seo/programmatic/registry";
import { renderProgrammaticPage } from "@/lib/seo/programmatic/render-page";

export const revalidate = 86_400;

type Params = { provincia: string; municipio: string };

export async function generateStaticParams(): Promise<Params[]> {
  return (await pagesForKind("pisos-rentables-municipio")).map((p) => ({
    provincia: p.provincia,
    municipio: p.municipio!,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { provincia, municipio } = await params;
  return metadataForProgrammaticPath(`/pisos-rentables/${provincia}/${municipio}`);
}

export default async function PisosRentablesMunicipioPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { provincia, municipio } = await params;
  return renderProgrammaticPage(`/pisos-rentables/${provincia}/${municipio}`);
}