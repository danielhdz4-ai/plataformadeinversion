"use client";

import type { HeroDeal } from "@/components/home/CinematicMarquee";
import { CinematicMarquee } from "@/components/home/CinematicMarquee";
import { LatestArticlesSection } from "@/components/home/LatestArticlesSection";
import { InicioFeedLoading } from "@/components/home/InicioFeedLoading";
import { RecentlyAddedSection } from "@/components/home/RecentlyAddedSection";
import { RadarOpportunityCard } from "@/components/oportunidades/RadarOpportunityCard";
import { FreemiumOnboarding } from "@/components/app/FreemiumOnboarding";
import { PaywallCard } from "@/components/platform/PaywallCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { AppEmptyState, AppPage, AppPageBody, AppPillButton } from "@/components/ui/AppPage";
import { withShowcaseTeasers } from "@/lib/platform/showcase-teaser";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { decodeListingTitle } from "@/lib/decode-html";
import type { ListingSummary } from "@/lib/listing/summary-types";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type FeedItem = {
  id: string;
  title: string | null;
  city: string | null;
  postalCode: string | null;
  price: number;
  sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sourcePortal: string | null;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
  scrapedAt: string | null;
  roi: number | null;
  rentEst: number | null;
  discountPct?: number | null;
  discountVerified?: boolean;
  score?: number | null;
  valuationMid?: number | null;
  scoreVersion?: string | null;
  needsReview?: boolean;
  dataConfidence?: string | null;
  engineV2?: boolean;
  summary?: ListingSummary | null;
};

type CatalogStats = {
  withAnalysis?: number;
  saleActiveTotal?: number;
  new7d?: number;
  verifiedDiscount?: number;
  opportunitiesQualified?: number;
  listableVisible?: number;
  municipalities?: number;
  primaryCount?: number;
  total?: number;
};

// v3: invalida la caché obsoleta de versiones anteriores (p. ej. 363 frente a 351 del feed).
const CATALOG_CACHE_KEY = "ri-inicio-catalog-stats-v3";
const CATALOG_CACHE_MAX_AGE_MS = 30 * 60 * 1000;

/** Misma clave que Oportunidades: reutiliza el feed si el usuario ya pasó por ahí. */
const OPP_FEED_CACHE_PREFIX = "radar-opp-feed-v2";
const INICIO_FEED_CACHE_KEY = "ri-inicio-feed-v1";
const INICIO_FEED_CACHE_MAX_AGE_MS = 90_000;
/** Basta para carruseles + rejilla (36); showcase=1 pide 3× en servidor para diversidad CP. */
const INICIO_FEED_LIMIT = 48;

type FeedCacheBody = {
  items?: FeedItem[];
  totalQualified?: number;
  hiddenByPlan?: number;
};

function readSessionFeedCache(key: string, maxAgeMs = INICIO_FEED_CACHE_MAX_AGE_MS): FeedCacheBody | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const cached = JSON.parse(raw) as { at: number; body: FeedCacheBody };
    if (Date.now() - cached.at > maxAgeMs) return null;
    if ((cached.body.items?.length ?? 0) === 0) return null;
    return cached.body;
  } catch {
    return null;
  }
}

function writeSessionFeedCache(key: string, body: FeedCacheBody) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), body }));
  } catch {
    /* quota */
  }
}

function readCatalogCache(): CatalogStats | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogStats & { cachedAt?: number };
    if (parsed.cachedAt && Date.now() - parsed.cachedAt > CATALOG_CACHE_MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCatalogCache(stats: CatalogStats) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify({ ...stats, cachedAt: Date.now() }));
  } catch {
    /* quota / privado */
  }
}

function mergeCountIntoCatalog(body: Record<string, unknown>): CatalogStats {
  const catalog = (body.catalog as CatalogStats | undefined) ?? {};
  return {
    ...catalog,
    primaryCount:
      (typeof body.total === "number" ? body.total : null) ??
      catalog.primaryCount ??
      catalog.withAnalysis,
    opportunitiesQualified:
      (typeof body.opportunitiesQualified === "number" ? body.opportunitiesQualified : null) ??
      catalog.opportunitiesQualified,
    listableVisible:
      typeof body.listableVisible === "number" ? body.listableVisible : catalog.listableVisible,
    municipalities: catalog.municipalities,
    new7d: catalog.new7d,
    withAnalysis: catalog.withAnalysis,
    verifiedDiscount: catalog.verifiedDiscount,
  };
}

type FeedResponse = {
  items?: FeedItem[];
  totalQualified?: number;
  hiddenByPlan?: number;
  preview?: boolean;
};

function Carousel({
  title,
  hint,
  href,
  children,
}: {
  title: string;
  hint?: string;
  href?: string;
  children: React.ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(760, el.clientWidth * 0.9), behavior: "smooth" });
  };
  return (
    <section className="brasa-rise">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
        </div>
        <div className="flex items-center gap-2">
          {href && (
            <Link href={href} className="text-xs font-semibold text-lime hover:underline">
              Ver todos →
            </Link>
          )}
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Anterior"
            className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted transition hover:border-lime/60 hover:text-lime"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Siguiente"
            className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted transition hover:border-lime/60 hover:text-lime"
          >
            ›
          </button>
        </div>
      </div>
      <div ref={trackRef} className="brasa-scroller">
        {children}
      </div>
    </section>
  );
}

function cardProps(item: FeedItem, index: number) {
  return {
    listingId: item.id,
    title: decodeListingTitle(item.title ?? "Inmueble"),
    city: item.city,
    postalCode: item.postalCode,
    price: item.price,
    sourcePortal: item.sourcePortal,
    thumbnailUrl: item.thumbnailUrl,
    bedrooms: item.bedrooms,
    bathrooms: item.bathrooms,
    sqm: item.sqm,
    roi: item.roi,
    rentEst: item.rentEst,
    sourceUrl: item.sourceUrl,
    scrapedAt: item.scrapedAt,
    summary: item.summary ?? null,
    returnTo: "/app/inicio",
    index,
    feedOpportunityScore: item.score,
    feedDiscountPct: item.discountPct,
    feedValuationMid: item.valuationMid,
    feedEngineV2:
      Boolean(item.engineV2) || String(item.scoreVersion ?? "").startsWith("v2-"),
    feedDiscountVerified: item.discountVerified,
    feedNeedsReview: item.needsReview,
    feedDataConfidence: item.dataConfidence,
  };
}

const CarouselCard = ({
  item,
  index,
  teaserLocked,
}: {
  item: FeedItem;
  index: number;
  teaserLocked?: boolean;
}) => (
  <div className="w-[272px]">
    <RadarOpportunityCard {...cardProps(item, index)} teaserLocked={teaserLocked} />
  </div>
);

export default function InicioPage() {
  const ent = useEntitlements();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [feedTotal, setFeedTotal] = useState<number | null>(null);
  const [hiddenByPlan, setHiddenByPlan] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState(false);
  const [marquee, setMarquee] = useState<HeroDeal[]>([]);
  const [catalogStats, setCatalogStats] = useState<CatalogStats | null>(() => readCatalogCache());

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45_000);
    const applyCatalog = (nextStats: CatalogStats | null) => {
      if (!nextStats || cancelled) return;
      writeCatalogCache(nextStats);
      setCatalogStats(nextStats);
    };

    const stale =
      readSessionFeedCache(INICIO_FEED_CACHE_KEY) ??
      readSessionFeedCache(`${OPP_FEED_CACHE_PREFIX}:national`);
    let showedStale = false;
    if (stale?.items?.length) {
      setItems(stale.items);
      if (typeof stale.totalQualified === "number") setFeedTotal(stale.totalQualified);
      setHiddenByPlan(stale.hiddenByPlan ?? 0);
      setLoading(false);
      showedStale = true;
    }

    void (async () => {
      try {
        const [countRes, catalogRes] = await Promise.all([
          fetch("/api/opportunities/count", { signal: controller.signal }),
          fetch("/api/public/catalog-stats", { signal: controller.signal }),
        ]);
        if (cancelled) return;
        let nextStats: CatalogStats | null = null;
        if (countRes.ok) {
          nextStats = mergeCountIntoCatalog((await countRes.json()) as Record<string, unknown>);
        } else if (catalogRes.ok) {
          nextStats = (await catalogRes.json()) as CatalogStats;
        }
        if (!nextStats) nextStats = readCatalogCache();
        applyCatalog(nextStats);
      } catch {
        applyCatalog(readCatalogCache());
      }
    })();

    void fetch("/api/public/hero-deals", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((hero: { items?: HeroDeal[] }) => {
        if (!cancelled) setMarquee(hero.items ?? []);
      })
      .catch(() => {});

    void (async () => {
      try {
        let feedRes = await fetch(
          `/api/opportunities?limit=${INICIO_FEED_LIMIT}&showcase=1&pins=0`,
          { signal: controller.signal }
        );
        if (!feedRes.ok && feedRes.status >= 500) {
          await new Promise((r) => setTimeout(r, 1200));
          feedRes = await fetch(
            `/api/opportunities?limit=${INICIO_FEED_LIMIT}&showcase=1&pins=0`,
            { signal: controller.signal }
          );
        }
        if (cancelled) return;
        const body = (feedRes.ok ? await feedRes.json() : {}) as FeedResponse;
        const fetched = body.items ?? [];
        if (feedRes.ok && fetched.length) {
          setItems(fetched);
          if (typeof body.totalQualified === "number") setFeedTotal(body.totalQualified);
          setHiddenByPlan(body.hiddenByPlan ?? 0);
          writeSessionFeedCache(INICIO_FEED_CACHE_KEY, {
            items: fetched,
            totalQualified: body.totalQualified,
            hiddenByPlan: body.hiddenByPlan,
          });
        } else if (!showedStale) {
          setFeedError(!feedRes.ok);
        }
      } catch {
        if (!showedStale && !cancelled) setFeedError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  const { top, maxDiscount, avgNet } = useMemo(() => {
    const withScore = [...items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const verified = items.filter((i) => i.discountVerified && i.discountPct != null);
    const discounts = verified.map((i) => i.discountPct).filter((d): d is number => d != null);
    const nets = items.map((i) => i.roi).filter((d): d is number => d != null);
    return {
      top: withScore.slice(0, 10),
      maxDiscount: discounts.length ? Math.max(...discounts) : null,
      avgNet: nets.length ? nets.reduce((a, b) => a + b, 0) / nets.length : null,
    };
  }, [items]);

  const bestDeal = items
    .filter((it) => it.discountVerified && (it.discountPct ?? 0) > 0)
    .reduce<FeedItem | null>((best, it) => {
      const d = it.discountPct ?? 0;
      const bd = best?.discountPct ?? 0;
      return d > bd ? it : best;
    }, null);

  const catalogReady =
    catalogStats != null &&
    ((catalogStats.primaryCount ?? catalogStats.withAnalysis ?? 0) > 0 ||
      (catalogStats.opportunitiesQualified ?? 0) > 0 ||
      (catalogStats.municipalities ?? 0) > 0);
  const catalogTotal =
    catalogStats?.primaryCount ?? catalogStats?.withAnalysis ?? 0;
  // El titular de Inicio debe ser exactamente lo navegable en el feed que se muestra.
  const activeOpportunities =
    feedTotal ?? catalogStats?.listableVisible ?? catalogStats?.opportunitiesQualified ?? 0;
  const municipalityCount = catalogStats?.municipalities ?? 0;
  const activeForCap = feedTotal ?? catalogStats?.listableVisible ?? catalogStats?.opportunitiesQualified ?? null;
  const rawNewWeek = catalogStats?.new7d;
  const newWeekCount =
    rawNewWeek != null && activeForCap != null
      ? Math.min(rawNewWeek, activeForCap)
      : rawNewWeek ?? null;

  const verifiedCarousel = useMemo(
    () =>
      [...items]
        .filter(
          (it) =>
            it.discountVerified &&
            (it.score ?? 0) >= 60 &&
            it.discountPct != null &&
            (it.roi ?? 0) > 0 &&
            Boolean(it.thumbnailUrl)
        )
        .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
        .slice(0, 20),
    [items]
  );

  const scoreTop = (n: number) =>
    [...items]
      .filter((it) => it.price >= 28_000 && it.price <= 350_000)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, n);

  const catalogGrid = useMemo(
    () => [...items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 36),
    [items]
  );

  return (
    <AppPage>
      <AppPageBody wide>
        <div className="space-y-10">
          {!ent.loading && ent.previewMode && ent.loggedIn && (
            <FreemiumOnboarding
              dismissedAt={ent.onboardingDismissedAt}
              serverSteps={ent.onboardingSteps}
            />
          )}

          {!ent.loading && ent.previewMode && hiddenByPlan > 0 && (
            <PaywallCard
              compact
              title="Vista previa del escaparate"
              description={`En plan Gratis mostramos ${ent.showcaseLimit ?? 10} inmuebles en esta página. Hay al menos ${hiddenByPlan.toLocaleString("es-ES")} más en el catálogo nacional.`}
              primaryHref="/app/premium?plan=starter"
              primaryLabel="Ver Starter"
              secondaryHref="/app/oportunidades"
              secondaryLabel="Ir a oportunidades"
            />
          )}

          {/* ── Hero ── */}
          <div className="brasa-glow brasa-rise relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-deep via-deep to-void px-5 pb-7 pt-6 lg:px-7">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              <span className="brasa-live-dot inline-block h-1.5 w-1.5 rounded-full bg-lime" />
              Catálogo en vivo ·{" "}
              {catalogReady
                ? municipalityCount.toLocaleString("es-ES")
                : "Actualizando"}{" "}
              municipios
            </div>
            <h1 className="mt-3 max-w-3xl text-[32px] font-extrabold leading-[1.06] tracking-[-1.2px] text-ink sm:text-[42px]">
              {catalogReady && catalogTotal > 0 ? (
                <>
                  Hay <span className="text-lime">{catalogTotal.toLocaleString("es-ES")}</span> anuncios analizados.{" "}
                  <span className="text-ink-muted">Las mejores, primero.</span>
                </>
              ) : (
                <>
                  <span className="text-lime">Radar</span> encendido.{" "}
                  <span className="text-ink-muted">Escaneando el mercado ahora.</span>
                </>
              )}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Inmuebles de bancos y particulares con descuento frente a su valoración notarial, rentabilidad
              determinista y coste real de compra. Sin humo.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <AppPillButton href="/app/oportunidades" variant="accent">
                Ver todas las oportunidades →
              </AppPillButton>
              <AppPillButton href="/app/explorar">Explorar mapa</AppPillButton>
              {bestDeal && (
                <Link
                  href={`/app/listings/${bestDeal.id}`}
                  className="ml-1 text-xs font-semibold text-lime underline-offset-4 hover:underline"
                >
                  El chollo del día: −{Math.round(bestDeal.discountPct ?? 0)} % en{" "}
                  {decodeListingTitle(bestDeal.city ?? "")}
                </Link>
              )}
            </div>
          </div>

          {/* ── Cinta infinita de chollos reales ── */}
          <CinematicMarquee initial={marquee} />

          {/* KPIs (tras el feed; mientras carga, InicioFeedLoading incluye placeholders) */}
          {!loading && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                label: "En el radar (vitrina navegable)",
                value: activeOpportunities,
                suffix: "",
                hidden: !catalogReady,
              },
              {
                label: "Mejor descuento verificado",
                value: maxDiscount ?? 0,
                suffix: " %",
                prefix: maxDiscount != null ? "−" : "",
                accent: true,
                hidden: maxDiscount == null,
              },
              {
                label: "ROI bruto medio",
                value: avgNet ?? 0,
                suffix: " %",
                decimals: 1,
                hidden: avgNet == null,
              },
              {
                label: "Nuevas esta semana",
                value: newWeekCount ?? 0,
                suffix: "",
                hidden: !catalogReady || newWeekCount == null,
              },
            ]
              .filter((k) => !(k as { hidden?: boolean }).hidden)
              .map((k, i) => (
              <div
                key={k.label}
                className="brasa-card brasa-rise p-4"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">{k.label}</p>
                <p
                  className={`mt-1.5 text-[26px] font-extrabold leading-none tracking-tight ${
                    k.accent ? "text-lime" : "text-ink"
                  }`}
                >
                  <>
                    {k.prefix ?? ""}
                    <AnimatedNumber
                      value={k.value}
                      format={(n) =>
                        k.decimals
                          ? n.toLocaleString("es-ES", {
                              maximumFractionDigits: k.decimals,
                              minimumFractionDigits: k.decimals,
                            })
                          : Math.round(n).toLocaleString("es-ES")
                      }
                    />
                    {k.suffix}
                  </>
                </p>
              </div>
            ))}
          </div>
          )}

          {loading && <InicioFeedLoading />}

          {!loading && items.length === 0 && (
            <AppEmptyState
              title={feedError ? "No hemos podido cargar el catálogo" : "Aún sin inventario fresco"}
              description={
                feedError
                  ? "Vuelve a intentarlo en unos segundos o abre el feed completo de Oportunidades."
                  : "Estamos importando anuncios. En unos minutos aparecerán aquí los chollos reales de bancos y agencias."
              }
              action={<AppPillButton href="/app/oportunidades">Abrir Oportunidades</AppPillButton>}
            />
          )}

          {!loading && items.length > 0 && (
            <>
              {verifiedCarousel.length > 0 && (
                <Carousel
                  title="Mejores oportunidades verificadas"
                  hint="Score ≥ 60, descuento verificado y datos completos (máx. 2 por ciudad)."
                  href="/app/oportunidades"
                >
                  {withShowcaseTeasers(verifiedCarousel, ent.previewMode && !ent.loading).map(
                    (it, i) => (
                      <CarouselCard key={it.id} item={it} index={i} teaserLocked={it.teaserLocked} />
                    )
                  )}
                </Carousel>
              )}

              <Carousel title="Top 5 por score" hint="Los que mejor puntúan en descuento, rentabilidad y frescura." href="/app/oportunidades">
                {withShowcaseTeasers(scoreTop(5), ent.previewMode && !ent.loading).map((it, i) => (
                  <CarouselCard key={it.id} item={it} index={i} teaserLocked={it.teaserLocked} />
                ))}
              </Carousel>

              <Carousel title="Top 3 del radar" hint="Lo que un inversor debería mirar hoy." href="/app/oportunidades">
                {withShowcaseTeasers(scoreTop(3), ent.previewMode && !ent.loading).map((it, i) => (
                  <CarouselCard key={it.id} item={it} index={i} teaserLocked={it.teaserLocked} />
                ))}
              </Carousel>

              <section className="brasa-rise space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-ink">Catálogo en scroll</h2>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Viviendas accesibles de toda España con foto y datos de rentabilidad.
                    </p>
                  </div>
                  <AppPillButton href="/app/oportunidades" variant="accent">
                    Ver más oportunidades
                  </AppPillButton>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {withShowcaseTeasers(catalogGrid, ent.previewMode && !ent.loading).map((it, i) => (
                    <div key={it.id} className="min-w-0">
                      <RadarOpportunityCard {...cardProps(it, i)} teaserLocked={it.teaserLocked} />
                    </div>
                  ))}
                </div>
              </section>

              {/* Diferenciador: comparador de las 3 mejores compras del día */}
              <section className="brasa-rise">
                <div className="mb-3">
                  <h2 className="text-lg font-bold tracking-tight text-ink">Comparador del día</h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Coste real con ITP y gastos de cierre, renta estimada y rentabilidad bruta, lado a lado.
                  </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="grid grid-cols-4 gap-2 border-b border-line bg-deep px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                    <span>Inmueble</span>
                    <span className="text-right">Precio</span>
                    <span className="text-right">Coste real</span>
                    <span className="text-right">Bruta</span>
                  </div>
                  {top.slice(0, 3).map((it, i) => {
                    const taxPct = it.summary?.roi.purchaseTaxPct ?? 10;
                    const extra = it.price * (taxPct / 100) + (it.price * 0.01 + 300);
                    const grossRoi = it.roi ?? null;
                    return (
                      <Link
                        key={it.id}
                        href={`/app/listings/${it.id}`}
                        className="grid grid-cols-4 items-center gap-2 border-b border-line px-4 py-3 text-sm last:border-0 transition hover:bg-raised"
                        style={{ animationDelay: `${i * 60}ms` }}
                      >
                        <span className="truncate font-semibold text-ink">
                          {decodeListingTitle(it.title ?? "Inmueble")}
                        </span>
                        <span className="text-right tabular-nums text-ink">
                          {it.price.toLocaleString("es-ES")} €
                        </span>
                        <span className="text-right tabular-nums text-ink-muted">
                          {(it.price + extra).toLocaleString("es-ES")} €
                        </span>
                        <span className="text-right font-bold tabular-nums text-lime">
                          {grossRoi != null ? `${grossRoi.toFixed(1)} %` : "s/d"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          <RecentlyAddedSection returnTo="/app/inicio" />
          <LatestArticlesSection />
        </div>
      </AppPageBody>
    </AppPage>
  );
}
