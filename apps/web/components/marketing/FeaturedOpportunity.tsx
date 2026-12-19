import Image from "next/image";
import { listingImageSkipNextOptimizer } from "@/lib/listing/listing-thumbnail";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { FramedModule } from "@/components/ui/FramedModule";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { Pill } from "@/components/ui/Pill";
import { ScoreBadge } from "@/components/ui/ScoreBadge";
import { SectionShell } from "@/components/ui/SectionShell";
import { formatEur, formatInt, formatPct } from "@/lib/ui/format";
import { Disclaimer } from "./Disclaimer";
import { Reveal } from "./Reveal";

export function FeaturedOpportunity({ data }: { data: OpportunityCardData | undefined }) {
  if (!data) return null;
  const discount = data.discountPct != null && data.discountPct > 0 ? `−${Math.round(data.discountPct)} %` : null;
  const rows = [
    { label: "Precio", value: formatEur(data.price), strong: true },
    { label: "Valoración", value: formatEur(data.valuation) },
    { label: "Descuento", value: discount },
    { label: "ROI neto", value: formatPct(data.roiNet) },
    { label: "Superficie", value: data.sqm ? `${formatInt(data.sqm)} m²` : null },
  ].filter((r) => r.value) as { label: string; value: string; strong?: boolean }[];
  const photo = data.photoUrl ? `/api/image-proxy?u=${encodeURIComponent(data.photoUrl)}` : null;

  return (
    <SectionShell variant="dark" labelledBy="featured-title" className="!pt-8">
      <Reveal>
        <div className="mb-12 max-w-2xl">
          <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Una oportunidad real</p>
          <h2 id="featured-title" className="font-heading text-headline font-light">
            Descubre una oportunidad real del radar
          </h2>
        </div>
      </Reveal>
      <Reveal delay={0.1}>
        <FramedModule title="Oportunidad destacada" accent bodyClassName="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-tile bg-ink-700">
            {photo ? (
              <Image
                src={photo}
                alt={data.title ?? `Vivienda en ${data.city ?? "España"}`}
                fill
                sizes="(min-width: 1024px) 600px, 100vw"
                unoptimized={listingImageSkipNextOptimizer(photo)}
                className="object-cover"
              />
            ) : null}
            {data.city ? <Pill variant="solid" className="absolute left-4 top-4">{data.city}</Pill> : null}
            <ScoreBadge score={data.score} className="absolute right-4 top-4" />
          </div>
          <div className="flex flex-col justify-between gap-6">
            <DataTable rows={rows} caption="Datos de la oportunidad destacada" />
            {data.roiNet != null ? (
              <div className="rounded-tile bg-lime-300 p-5 text-lime-ink">
                <p className="text-sm">Con esta compra, tu ROI neto estimado sería</p>
                <p className="tnum mt-1 font-heading text-4xl font-light">{formatPct(data.roiNet)}</p>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-4">
              <Button href="/metodologia" className="!bg-ink-950 !text-white ring-1 ring-white/20 hover:!bg-black">
                Ver cómo se calcula
              </Button>
              {data.sourceUrl ? (
                <a
                  href={data.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="text-sm text-[var(--ds-mute)] underline underline-offset-4 hover:text-white"
                >
                  Ver anuncio original ↗
                </a>
              ) : null}
            </div>
          </div>
        </FramedModule>
      </Reveal>
      <Disclaimer short className="mt-5" />
    </SectionShell>
  );
}
