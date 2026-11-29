import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandLockupHorizontal, BrandLogoStacked } from "@/components/brand/BrandLockup";
import { SectionShell } from "@/components/ui/SectionShell";
import { DesignShowcase } from "./DesignShowcase";

export const metadata: Metadata = {
  title: "Sistema de diseño",
  robots: { index: false, follow: false },
};

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main>
      <SectionShell variant="dark" className="!pb-0">
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[var(--ds-line)] pb-8">
          <BrandLockupHorizontal />
          <p className="max-w-md text-sm text-[var(--ds-mute)]">
            Página interna (solo desarrollo, noindex). Las cifras son de muestra y no se publican.
          </p>
        </div>
      </SectionShell>
      <SectionShell variant="dark" labelledBy="ds-dark-title">
        <h1 id="ds-dark-title" className="mb-12 font-heading text-display font-light">
          Sobre negro mate
        </h1>
        <DesignShowcase />
        <div className="mt-16">
          <BrandLogoStacked />
        </div>
      </SectionShell>
      <SectionShell variant="light" labelledBy="ds-light-title">
        <h2 id="ds-light-title" className="mb-12 font-heading text-display font-light">
          Sobre blanco roto
        </h2>
        <DesignShowcase />
      </SectionShell>
    </main>
  );
}
