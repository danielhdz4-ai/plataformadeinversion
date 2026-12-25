import type { Metadata } from "next";
import { metadataForProgrammaticPath } from "@/lib/seo/programmatic/metadata-for-path";
import { pagesForKind } from "@/lib/seo/programmatic/registry";
import { renderProgrammaticPage } from "@/lib/seo/programmatic/render-page";

export const revalidate = 86_400;

type Params = { provincia: string; municipio: string; precio: string };

export async function generateStaticParams(): Promise<Params[]> {
  return (await pagesForKind("pisos-baratos-precio")).map((p) => ({
    provincia: p.provincia,
    municipio: p.municipio!,
    precio: String(p.priceMax ?? ""),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { provincia, municipio, precio } = await params;
  return metadataForProgrammaticPath(
    `/pisos-baratos/${provincia}/${municipio}/menos-de-${precio}`
  );
}

export default async function PisosBaratosPrecioPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { provincia, municipio, precio } = await params;
  return renderProgrammaticPage(
    `/pisos-baratos/${provincia}/${municipio}/menos-de-${precio}`
  );
}