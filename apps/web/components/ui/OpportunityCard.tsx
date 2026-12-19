"use client";

import Image from "next/image";
import Link from "next/link";
import { listingFallbackImage } from "@/lib/images";
import { listingImageSkipNextOptimizer } from "@/lib/listing/listing-thumbnail";
import { cn } from "@/lib/ui/cn";
import { formatDaysAgo, formatEur, formatInt, formatPct } from "@/lib/ui/format";
import { DataTable } from "./DataTable";
import { FramedModule } from "./FramedModule";
import { IconBath, IconBed, IconRuler } from "./icons";
import { Pill } from "./Pill";
import { ScoreBadge } from "./ScoreBadge";

/** Tarjeta ligera de oportunidad (snapshot / `/api/showcase`). Solo datos del propio radar. */
export type OpportunityCardData = {
  id: string;
  /** Ficha interna o destino al hacer clic si no hay `onSelect`. */
  href?: string;
  title?: string | null;
  city: string | null;
  province?: string | null;
  /** URL original de la foto principal; se sirve vía `/api/image-proxy`. */
  photoUrl: string | null;
  price: number;
  valuation: number | null;
  /** Descuento sobre valoración en %, p. ej. 18 para «−18 %». */
  discountPct: number | null;
  roiNet: number | null;
  score: number | null;
  sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  daysAgo: number | null;
  sourceUrl?: string | null;
  /** Desglose del score (puntos por factor) para el modal. */
  scoreParts?: { label: string; points: number }[];
};

export type OpportunityCardVariant = "compact" | "default" | "featured";

function photoSrc(url: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("/")) return url;
  if (/^https?:\/\//i.test(url)) return `/api/image-proxy?u=${encodeURIComponent(url)}`;
  return null;
}

function discountLabel(pct: number | null): string | null {
  if (pct == null || !Number.isFinite(pct) || pct <= 0 || pct > 60) return null;
  return `−${Math.round(pct)} % vs valoración`;
}

function CardPhoto({
  data,
  ratio,
  sizes,
  priority,
  compact,
}: {
  data: OpportunityCardData;
  ratio: string;
  sizes: string;
  priority?: boolean;
  compact?: boolean;
}) {
  const src = photoSrc(data.photoUrl);
  const fallback = src ? null : listingFallbackImage(data.id);
  const alt = data.title?.trim() || `Vivienda en ${data.city ?? "España"}`;
  return (
    <div className={cn("relative w-full overflow-hidden bg-ink-700", ratio)}>
      <Image
        src={src ?? fallback!.src}
        alt={src ? alt : ""}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={listingImageSkipNextOptimizer(src)}
        placeholder={fallback ? "blur" : "empty"}
        blurDataURL={fallback?.blurDataURL}
        className="object-cover transition-transform duration-500 group-hover/card:scale-[1.03]"
        style={fallback ? { objectPosition: fallback.objectPosition } : undefined}
      />
      {data.city ? (
        <Pill variant="solid" className="absolute left-3 top-3 max-w-[70%] truncate">
          {data.city}
        </Pill>
      ) : null}
      {data.score != null ? (
        <ScoreBadge
          score={data.score}
          size={compact ? "sm" : "md"}
          className="absolute right-3 top-3"
        />
      ) : null}
    </div>
  );
}

function Specs({ data }: { data: OpportunityCardData }) {
  const items = [
    data.sqm ? { icon: <IconRuler size={15} />, text: `${formatInt(data.sqm)} m²` } : null,
    data.bedrooms != null ? { icon: <IconBed size={15} />, text: `${data.bedrooms} hab.` } : null,
    data.bathrooms != null ? { icon: <IconBath size={15} />, text: `${data.bathrooms} baño${data.bathrooms === 1 ? "" : "s"}` } : null,
  ].filter(Boolean) as { icon: React.ReactNode; text: string }[];
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ds-mute)]">
      {items.map((it) => (
        <li key={it.text} className="tnum inline-flex items-center gap-1.5">
          {it.icon}
          {it.text}
        </li>
      ))}
    </ul>
  );
}

/**
 * Pieza clave de la web pública. Con `onSelect` actúa como botón (abre el
 * modal de oportunidad); sin él, enlaza a `href`.
 */
export function OpportunityCard({
  data,
  variant = "default",
  onSelect,
  priority = false,
  className,
}: {
  data: OpportunityCardData;
  variant?: OpportunityCardVariant;
  onSelect?: (data: OpportunityCardData) => void;
  priority?: boolean;
  className?: string;
}) {
  const price = formatEur(data.price);
  const valuation = formatEur(data.valuation);
  const discount = discountLabel(data.discountPct);
  const roi = formatPct(data.roiNet);
  const age = formatDaysAgo(data.daysAgo);
  const label = `${data.title?.trim() || `Vivienda en ${data.city ?? "España"}`}${price ? `, ${price}` : ""}`;

  const hit = onSelect ? (
    <button
      type="button"
      onClick={() => onSelect(data)}
      className="absolute inset-0 z-10 cursor-pointer rounded-[inherit]"
      aria-label={`Ver oportunidad: ${label}`}
    />
  ) : data.href ? (
    <Link
      href={data.href}
      className="absolute inset-0 z-10 rounded-[inherit]"
      aria-label={`Ver oportunidad: ${label}`}
    />
  ) : null;

  if (variant === "featured") {
    const rows = [
      { label: "Precio", value: price, strong: true },
      { label: "Valoración", value: valuation },
      { label: "Descuento", value: discount ? discount.replace(" vs valoración", "") : null },
      { label: "ROI neto", value: roi },
      { label: "Superficie", value: data.sqm ? `${formatInt(data.sqm)} m²` : null },
    ].filter((r) => r.value) as { label: string; value: string; strong?: boolean }[];
    return (
      <FramedModule
        as="article"
        title="Oportunidad destacada"
        accent
        className={cn("group/card relative", className)}
        bodyClassName="grid gap-6 md:grid-cols-2"
      >
        <div className="overflow-hidden rounded-tile">
          <CardPhoto
            data={data}
            ratio="aspect-[4/3]"
            sizes="(min-width: 768px) 40vw, 100vw"
            priority={priority}
          />
        </div>
        <div className="flex flex-col justify-center gap-4">
          {age ? <span className="text-xs text-[var(--ds-mute)]">{age}</span> : null}
          <DataTable rows={rows} caption="Datos de la oportunidad" />
          <Specs data={data} />
        </div>
        {hit}
      </FramedModule>
    );
  }

  const compact = variant === "compact";
  return (
    <article
      className={cn(
        "group/card relative flex flex-col overflow-hidden rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] text-[var(--ds-fg)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--ds-accent-line)] hover:shadow-soft",
        compact ? "w-64 shrink-0" : "w-full",
        className
      )}
    >
      <CardPhoto
        data={data}
        ratio="aspect-[4/3]"
        sizes={compact ? "256px" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
        priority={priority}
        compact={compact}
      />
      <div className={cn("flex flex-1 flex-col gap-2", compact ? "p-3" : "gap-3 p-4")}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className={cn("tnum font-heading font-medium", compact ? "text-lg" : "text-xl")}>
            {price}
          </span>
          {discount ? (
            <span className="rounded-btn bg-lime-300 px-2 py-0.5 text-xs font-medium text-lime-ink">
              {compact ? discount.replace(" vs valoración", "") : discount}
            </span>
          ) : null}
        </div>
        {valuation && !compact ? (
          <p className="tnum text-xs text-[var(--ds-mute)]">Valoración {valuation}</p>
        ) : null}
        {compact ? null : (
          <>
            <div className="border-t border-[var(--ds-line)] pt-3">
              <Specs data={data} />
            </div>
            <div className="mt-auto flex items-center justify-between pt-1 text-xs text-[var(--ds-mute)]">
              {roi ? (
                <span className="tnum text-[var(--ds-fg)]">
                  ROI neto <strong className="font-medium">{roi}</strong>
                </span>
              ) : (
                <span />
              )}
              {age ? <span>{age}</span> : null}
            </div>
          </>
        )}
        {compact && roi ? (
          <p className="tnum text-xs text-[var(--ds-mute)]">ROI neto {roi}</p>
        ) : null}
      </div>
      {hit}
    </article>
  );
}
