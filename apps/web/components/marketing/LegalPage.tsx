import type { ReactNode } from "react";
import { LEGAL } from "@/lib/legal-config";
import { PageHero } from "./PageHero";
import { Prose } from "./Prose";

export function Pending({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>;
  return <span className="text-[var(--ds-mute)]">[{label}: pendiente de completar por el titular]</span>;
}

export function LegalPage({ title, intro, path, children }: { title: string; intro: string; path: string; children: ReactNode }) {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={title}
        intro={intro}
        crumbs={[{ name: title, path }]}
        updated={LEGAL.updated}
      />
      <Prose>{children}</Prose>
    </>
  );
}
