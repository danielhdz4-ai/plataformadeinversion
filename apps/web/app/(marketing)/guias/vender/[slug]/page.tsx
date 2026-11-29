import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Prose } from "@/components/marketing/Prose";
import { PageHero } from "@/components/marketing/PageHero";
import { findVenderGuide, VENDER_GUIDES } from "@/lib/vender/guides";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return VENDER_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = findVenderGuide(slug);
  if (!g) return {};
  return pageMetadata({
    title: g.title,
    description: g.description,
    path: `/guias/vender/${g.slug}`,
    noindex: g.status === "draft",
    follow: true,
  });
}

export default async function VenderGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = findVenderGuide(slug);
  if (!g) notFound();
  return (
    <>
      <PageHero
        eyebrow="Guía · borrador"
        title={g.title}
        intro={g.description}
        crumbs={[
          { name: "Guías", path: "/guias" },
          { name: "Vender", path: "/vender" },
          { name: g.title, path: `/guias/vender/${g.slug}` },
        ]}
        updated="29 de noviembre de 2026"
      />
      <Prose>
        {g.body.map((p) => (
          <p key={p} dangerouslySetInnerHTML={{ __html: p.includes("<!--") ? p.replace(/<!--.*?-->/g, "").trim() : p }} />
        ))}
        {g.relatedAsset ? (
          <p>
            <Link href={g.relatedAsset}>Ir a la landing del activo</Link>
          </p>
        ) : null}
        <p>
          <Link href="/vender#formulario-propietario">Solicitar valoración orientativa</Link>
        </p>
      </Prose>
    </>
  );
}