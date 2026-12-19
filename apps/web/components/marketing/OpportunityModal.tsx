"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { listingFallbackImage } from "@/lib/images";
import { listingImageSkipNextOptimizer } from "@/lib/listing/listing-thumbnail";
import { createClient } from "@/lib/supabase/client";
import { formatDaysAgo, formatEur, formatInt, formatPct } from "@/lib/ui/format";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { IconLock } from "@/components/ui/icons";
import { Modal } from "@/components/ui/Modal";
import { OpportunityCard, type OpportunityCardData, type OpportunityCardVariant } from "@/components/ui/OpportunityCard";
import { Pill } from "@/components/ui/Pill";
import { ScoreBadge } from "@/components/ui/ScoreBadge";
import { Disclaimer } from "./Disclaimer";

type Ctx = { open: (d: OpportunityCardData) => void };
const ModalCtx = createContext<Ctx | null>(null);

function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    let alive = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => alive && setSignedIn(Boolean(data.user)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return signedIn;
}

function proxied(url: string | null) {
  return url ? `/api/image-proxy?u=${encodeURIComponent(url)}` : null;
}

function Content({ data, signedIn, onDone }: { data: OpportunityCardData; signedIn: boolean; onDone: () => void }) {
  const src = proxied(data.photoUrl);
  const fallback = src ? null : listingFallbackImage(data.id);
  const parts = data.scoreParts ?? [];
  const discount =
    data.discountPct != null && data.discountPct > 0 ? `−${Math.round(data.discountPct)} %` : null;
  const rows = [
    { label: "Precio", value: formatEur(data.price), strong: true },
    { label: "Valoración", value: formatEur(data.valuation) },
    { label: "Descuento vs valoración", value: discount },
    { label: "ROI neto estimado", value: formatPct(data.roiNet) },
    { label: "Superficie", value: data.sqm ? `${formatInt(data.sqm)} m²` : null },
    { label: "Habitaciones / baños", value: data.bedrooms != null ? `${data.bedrooms} / ${data.bathrooms ?? "—"}` : null },
    { label: "Publicado", value: formatDaysAgo(data.daysAgo) },
  ].filter((r) => r.value) as { label: string; value: string; strong?: boolean }[];

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-tile bg-ink-700">
        <Image
          src={src ?? fallback!.src}
          alt={src ? (data.title ?? `Vivienda en ${data.city ?? "España"}`) : ""}
          fill
          sizes="(min-width: 768px) 400px, 100vw"
          unoptimized={listingImageSkipNextOptimizer(src)}
          className="object-cover"
        />
        {data.city ? <Pill variant="solid" className="absolute left-3 top-3">{data.city}</Pill> : null}
        <ScoreBadge score={data.score} className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-col gap-5">
        <DataTable rows={rows} caption="Datos de la oportunidad" />
        <div>
          <p className="mb-2 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Desglose del score</p>
          {parts.length > 0 ? (
            <ul className="space-y-1.5 text-sm">
              {parts.map((p, i) => {
                const locked = !signedIn && i >= 2;
                return (
                  <li
                    key={p.label}
                    className="flex items-center justify-between gap-3 border-b border-[var(--ds-line)] pb-1.5"
                    aria-hidden={locked || undefined}
                  >
                    <span className={locked ? "select-none blur-[5px]" : undefined}>{p.label}</span>
                    <span className={`tnum ${locked ? "select-none blur-[5px]" : ""}`}>
                      {p.points > 0 ? "+" : ""}
                      {p.points}
                    </span>
                  </li>
                );
              })}
              {!signedIn && parts.length > 2 ? (
                <li className="flex items-center gap-2 pt-1 text-xs text-[var(--ds-mute)]">
                  <IconLock size={14} /> Desglose completo con cuenta
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="text-sm text-[var(--ds-mute)]">Desglose no disponible para este anuncio.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          {signedIn ? (
            <Button href={data.href ?? "/app/oportunidades"} onClick={onDone}>
              Abrir ficha completa
            </Button>
          ) : (
            <>
              <Button href="/registro" onClick={onDone}>
                Crear cuenta gratis
              </Button>
              <Button href="/precios" variant="secondary" arrow onClick={onDone}>
                Mejorar a Plus
              </Button>
            </>
          )}
        </div>
        {data.sourceUrl ? (
          <Link
            href={data.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-sm text-[var(--ds-mute)] underline underline-offset-4 hover:text-[var(--ds-fg)]"
          >
            Ver anuncio original ↗
          </Link>
        ) : null}
        <Disclaimer short />
      </div>
    </div>
  );
}

export function OpportunityModalProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<OpportunityCardData | null>(null);
  const signedIn = useSignedIn();
  const open = useCallback((d: OpportunityCardData) => setCurrent(d), []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <ModalCtx.Provider value={value}>
      {children}
      <Modal
        open={current !== null}
        onClose={() => setCurrent(null)}
        title={current?.title?.trim() || `Oportunidad en ${current?.city ?? "España"}`}
        className="max-w-4xl"
      >
        {current ? <Content data={current} signedIn={signedIn} onDone={() => setCurrent(null)} /> : null}
      </Modal>
    </ModalCtx.Provider>
  );
}

/** Tarjeta de la web pública: al hacer clic abre el modal de oportunidad. */
export function MarketingCard({
  data,
  variant,
  priority,
  className,
}: {
  data: OpportunityCardData;
  variant?: OpportunityCardVariant;
  priority?: boolean;
  className?: string;
}) {
  const ctx = useContext(ModalCtx);
  return (
    <OpportunityCard
      data={data}
      variant={variant}
      priority={priority}
      className={className}
      onSelect={ctx ? ctx.open : undefined}
    />
  );
}
