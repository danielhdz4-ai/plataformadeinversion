"use client";

import { decodeListingTitle } from "@/lib/decode-html";
import { portalBadge } from "@/lib/portals";
import { formatRelativeTime } from "@/lib/ui/format-relative";
import { listingDetailHref } from "@/lib/listing/return-navigation";
import { InlineProgress } from "@/components/ui/AnalysisProgress";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type RecentRow = {
  id: string;
  title: string | null;
  city: string | null;
  postalCode: string | null;
  price: number;
  sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sourcePortal: string | null;
  thumbnailUrl: string | null;
  ingestedAt: string | null;
  scrapedAt: string | null;
  roi: number | null;
  discountPct: number | null;
  score: number | null;
  valuationMid: number | null;
};

function thumb(u: string | null | undefined) {
  if (!u) return null;
  return /^https?:\/\//i.test(u) ? `/api/image-proxy?u=${encodeURIComponent(u)}` : u;
}

function fmtEuro(n: number) {
  return n.toLocaleString("es-ES", { maximumFractionDigits: 0 });
}

export function RecentlyAddedSection({ returnTo = "/app/inicio" }: { returnTo?: string }) {
  const [rows, setRows] = useState<RecentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [latestCursor, setLatestCursor] = useState<string | null>(null);

  const load = async (since?: string | null) => {
    const params = new URLSearchParams({ limit: "16", order: "created" });
    if (since) params.set("since", since);
    const r = await fetch(`/api/listings/recent?${params.toString()}`);
    if (!r.ok) return null;
    return (await r.json()) as { items?: RecentRow[] };
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const body = await load();
        if (cancelled) return;
        setRows(body?.items ?? []);
        const top = body?.items?.[0]?.ingestedAt;
        if (top) setLatestCursor(top);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!latestCursor) return;
    const id = window.setInterval(() => {
      void (async () => {
        const body = await load(latestCursor);
        const fresh = body?.items ?? [];
        if (!fresh.length) return;
        setRows((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const merged = [...fresh.filter((f) => !seen.has(f.id)), ...prev];
          return merged.slice(0, 24);
        });
        const top = fresh[0]?.ingestedAt;
        if (top) setLatestCursor(top);
      })();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [latestCursor]);

  const newToday = useMemo(() => {
    const dayAgo = Date.now() - 86400000;
    return rows.filter((r) => r.ingestedAt && Date.parse(r.ingestedAt) >= dayAgo).length;
  }, [rows]);

  if (!loading && rows.length === 0) return null;

  return (
    <section className="brasa-rise space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Mercado en vivo</p>
          <h2 className="text-lg font-bold tracking-tight text-ink">Añadidos recientemente</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Lo último que entra en el radar desde Fotocasa, bancos y portales — actualizado cada minuto.
            {newToday > 0 && (
              <span className="ml-1 text-lime">
                +{newToday} hoy
              </span>
            )}
          </p>
        </div>
        <Link href="/app/oportunidades?sort=newest" className="text-xs font-semibold text-lime hover:underline">
          Ver todo el catálogo →
        </Link>
      </div>

      {loading && (
        <InlineProgress
          messages={[
            "Sincronizando altas del mercado…",
            "Priorizando lo más reciente del radar…",
          ]}
          className="mb-0"
        />
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_repeat(7,minmax(0,0.6fr))] gap-2 border-b border-line bg-deep px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted md:grid">
          <span>Inmueble</span>
          <span className="text-right">m²</span>
          <span className="text-right">Hab</span>
          <span className="text-right">Precio</span>
          <span className="text-right">Desc.</span>
          <span className="text-right">ROI</span>
          <span className="text-right">Score</span>
          <span className="text-right">Nuevo</span>
        </div>
        <ul className="divide-y divide-line">
          {(loading ? Array.from({ length: 6 }) : rows.slice(0, 12)).map((row, i) => {
            if (loading) {
              return (
                <li key={i} className="px-4 py-3">
                  <div className="shimmer h-10 rounded-lg bg-deep" />
                </li>
              );
            }
            const r = row as RecentRow;
            const href = listingDetailHref(r.id, returnTo);
            const when = formatRelativeTime(r.ingestedAt ?? r.scrapedAt);
            const priceM2 = r.sqm && r.sqm > 0 ? Math.round(r.price / r.sqm) : null;
            return (
              <li key={r.id}>
                <Link
                  href={href}
                  className="grid grid-cols-1 gap-2 px-4 py-3 transition hover:bg-raised md:grid-cols-[minmax(0,1.4fr)_repeat(7,minmax(0,0.6fr))] md:items-center"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {r.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb(r.thumbnailUrl)!}
                        alt=""
                        className="h-11 w-14 shrink-0 rounded-md object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="grid h-11 w-14 shrink-0 place-items-center rounded-md bg-deep text-[9px] text-ink-muted">
                        {portalBadge(r.sourcePortal).name.slice(0, 3)}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {decodeListingTitle(r.title ?? "Inmueble")}
                      </span>
                      <span className="block truncate text-[11px] text-ink-muted">
                        {r.city ?? "España"}
                        {r.postalCode ? ` · CP ${r.postalCode}` : ""}
                        {priceM2 != null ? ` · ${priceM2.toLocaleString("es-ES")} €/m²` : ""}
                      </span>
                    </span>
                  </span>
                  <span className="text-right text-xs tabular-nums text-ink-muted md:block">
                    {r.sqm ?? "s/d"}
                  </span>
                  <span className="text-right text-xs tabular-nums text-ink-muted md:block">
                    {r.bedrooms ?? "s/d"}
                  </span>
                  <span className="text-right text-sm font-bold tabular-nums text-ink md:block">
                    {fmtEuro(r.price)} €
                  </span>
                  <span className="text-right text-xs tabular-nums text-lime md:block">
                    {r.discountPct != null ? `−${Math.round(r.discountPct)} %` : "s/d"}
                  </span>
                  <span className="text-right text-xs font-semibold tabular-nums text-lime md:block">
                    {r.roi != null ? `${r.roi.toFixed(1)} %` : "s/d"}
                  </span>
                  <span className="text-right text-xs tabular-nums text-ink md:block">
                    {r.score != null ? Math.round(r.score) : "s/d"}
                  </span>
                  <span className="text-right text-[11px] font-medium text-lime md:block">Nueva · {when}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}