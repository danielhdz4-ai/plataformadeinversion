"use client";

import Image from "next/image";
import { Carousel } from "@/components/ui/Carousel";
import { SectionShell } from "@/components/ui/SectionShell";

export type Testimonial = {
  name: string;
  role: string;
  city: string;
  quote: string;
  photo?: string;
  verified: boolean;
};

/** Solo muestra testimonios verificados; con 0 no renderiza la sección. */
export function Testimonials({
  items,
  variant = "dark",
  title = "Lo que dicen quienes ya invierten con datos",
}: {
  items: Testimonial[];
  variant?: "dark" | "light";
  title?: string;
}) {
  const verified = items.filter((t) => t.verified === true);
  if (verified.length === 0) return null;
  return (
    <SectionShell variant={variant} labelledBy="testimonials-title">
      <h2 id="testimonials-title" className="mb-10 font-heading text-headline font-light">
        {title}
      </h2>
      <Carousel label="Testimonios" slideClassName="basis-full md:basis-1/2">
        {verified.map((t) => (
          <figure key={t.name} className="h-full rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-7">
            <blockquote className="text-lg leading-relaxed">“{t.quote}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-3 text-sm">
              {t.photo ? (
                <Image src={t.photo} alt="" width={40} height={40} className="size-10 rounded-full object-cover" />
              ) : null}
              <span>
                <strong className="font-medium">{t.name}</strong>
                <span className="block text-[var(--ds-mute)]">
                  {t.role} · {t.city}
                </span>
              </span>
            </figcaption>
          </figure>
        ))}
      </Carousel>
    </SectionShell>
  );
}
