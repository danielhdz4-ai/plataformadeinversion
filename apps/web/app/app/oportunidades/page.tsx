"use client";

import { ListingQuickView } from "@/components/listings/ListingQuickView";
import type { SidePanelListing } from "@/components/listings/ListingDetailSidePanel";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import { OpportunityFeedSkeleton } from "@/components/oportunidades/OpportunityFeedSkeleton";
import { OpportunityFeedToolbar } from "@/components/oportunidades/OpportunityFeedToolbar";
import { OpportunityQuickChips } from "@/components/oportunidades/OpportunityQuickChips";
import { RadarOpportunityCard } from "@/components/oportunidades/RadarOpportunityCard";
import { RadarOpportunityListRow } from "@/components/oportunidades/RadarOpportunityListRow";
import { ListingCompare, type CompareListing } from "@/components/listings/ListingCompare";
import { RoiScanMap } from "@/components/map/RoiScanMapLazy";
import type { GeocodeHit } from "@/lib/map/geocode-spain";
import { radiusFromBbox, ZONE_STOCK_TARGET } from "@/lib/map/cp-zone-stock";
import { cpFromGeocodeLabel } from "@/lib/map/geocode-spain";
import { applyListingViewPipeline } from "@/lib/listing/apply-opportunity-view";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { defaultListingFilters } from "@/lib/scan/listing-filter-defaults";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { filtersToUrlSearchParams, mergeUrlFiltersInto } from "@/lib/filters/url-sync";
import { decodeListingTitle } from "@/lib/decode-html";
import { PaywallCard } from "@/components/platform/PaywallCard";
import { prefsFromUser } from "@/lib/profile";
import { useSession } from "@/lib/ui/use-session";
import { markOnboardingStep } from "@/lib/platform/mark-onboarding-step";
import { withShowcaseTeasers } from "@/lib/platform/showcase-teaser";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { InlineProgress } from "@/components/ui/AnalysisProgress";
import { useListingSummaries } from "@/lib/listing/use-listing-summaries";
import { AppEmptyState, AppPage, AppPageBody, AppPageHeader, AppPillButton } from "@/components/ui/AppPage";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

type OppRow = {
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
  lng: number | null;
  lat: number | null;
  roi: number | null;
  rentEst: number | null;
  rentConfidence: string | null;
  /** Feed ligero: el resumen se pide aparte al abrir la ficha. */
  score?: number | null;
  discountPct?: number | null;
  valuationMid?: number | null;
  summary?: ListingSummary | null;
  scoreVersion?: string | null;
  discountVerified?: boolean;
  needsReview?: boolean;
  dataConfidence?: string | null;
};

type ViewMode = "grid" | "list" | "map";

const FEED_LIMIT = 100;
const FEED_CACHE_PREFIX = "radar-opp-feed-v2";

type ZoneContext = {
  lat: number;
  lng: number;
  cp: string | null;
  radiusM: number;
  label: string;
  bbox?: [number, number, number, number] | null;
};

function radiusFromGeocodeHit(hit: GeocodeHit): number {
  return radiusFromBbox(hit.bbox, 6500);
}

/** Feed ya viene pre-calificado por API; filtros UI parten abiertos. */
function defaultOportunidadFilters(): ScanRunFilters {
  return {
    ...defaultListingFilters(),
    minDiscountPct: 0,
    minOpportunityScore: 0,
    minRoiGross: 0,
    maxScrapedAgeDays: null,
    onlyWithRoi: false,
    priceMax: 2_000_000,
  };
}

function OportunidadesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<OppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [totalQualified, setTotalQualified] = useState(0);
  const [feedSource, setFeedSource] = useState<
    "stored" | "computed" | "escaparate" | "fallback" | "national" | "zone" | null
  >(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [activeCp, setActiveCp] = useState<string | null>(null);
  const [zone, setZone] = useState<ZoneContext | null>(null);
  const [zoneImporting, setZoneImporting] = useState(false);
  const [totalInZone, setTotalInZone] = useState<number | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const zoneNextOffsetRef = useRef(0);
  const itemsLenRef = useRef(0);
  const [zoneHasMore, setZoneHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const ZONE_PAGE = 80;
  const [filters, setFilters] = useState<ScanRunFilters>(() => defaultOportunidadFilters());

  useEffect(() => {
    itemsLenRef.current = items.length;
  }, [items.length]);
  const [sort, setSort] = useState<ListingSort>("score_desc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [summaryMode, setSummaryMode] = useState<"whole" | "rooms">("whole");
  const filtersUrlReady = useRef(false);
  const initialUrlEmpty = useRef(false);
  const prefsApplied = useRef(false);
  const { user } = useSession();
  const ent = useEntitlements();
  const [hiddenByPlan, setHiddenByPlan] = useState(0);
  const [feedOffset, setFeedOffset] = useState(0);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [hasMoreFeed, setHasMoreFeed] = useState(false);

  useEffect(() => {
    if (!ent.loading && ent.loggedIn && ent.previewMode) markOnboardingStep("explore");
  }, [ent.loading, ent.loggedIn, ent.previewMode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    initialUrlEmpty.current = [...params.keys()].length === 0;
    setFilters(mergeUrlFiltersInto(defaultOportunidadFilters(), params));
    const sortParam = params.get("sort");
    if (
      sortParam === "price_asc" ||
      sortParam === "price_desc" ||
      sortParam === "sqm_desc" ||
      sortParam === "roi_desc" ||
      sortParam === "score_desc" ||
      sortParam === "discount_desc" ||
      sortParam === "newest" ||
      sortParam === "price_sqm_asc"
    ) {
      setSort(sortParam);
    }
    const vm = params.get("view");
    if (vm === "grid" || vm === "list" || vm === "map") setViewMode(vm);
    const cp = params.get("cp");
    const postalOnly = params.get("postalOnly") === "1";
    if (cp?.length === 5) {
      setActiveCp(cp);
      setLocationQuery(cp);
      if (!postalOnly) {
        void fetch(`/api/geocode?q=${encodeURIComponent(cp)}`)
          .then((r) => r.json())
          .then((data: { results?: GeocodeHit[] }) => {
            const hit = data.results?.[0];
            if (!hit) return;
            setLocationQuery(hit.label);
            setZone({
              lat: hit.lat,
              lng: hit.lng,
              cp,
              radiusM: radiusFromGeocodeHit(hit),
              label: hit.label,
              bbox: hit.bbox,
            });
          })
          .catch(() => undefined);
      }
    }
    const listing = params.get("listing");
    if (listing) setSelected(listing);
    filtersUrlReady.current = true;
  }, []);

  useEffect(() => {
    if (!filtersUrlReady.current) return;
    const fp = filtersToUrlSearchParams(filters);
    fp.set("sort", sort);
    if (viewMode !== "grid") fp.set("view", viewMode);
    if (activeCp) fp.set("cp", activeCp);
    if (searchParams.get("postalOnly") === "1") fp.set("postalOnly", "1");
    const listing = searchParams.get("listing");
    if (listing) fp.set("listing", listing);
    router.replace(`/app/oportunidades?${fp.toString()}`, { scroll: false });
  }, [filters, sort, viewMode, activeCp, router, searchParams]);

  useEffect(() => {
    if (!user || prefsApplied.current || !initialUrlEmpty.current) return;
    prefsApplied.current = true;
    const p = prefsFromUser(user);
    setFilters((f) => ({
      ...f,
      minRoiGross: 0,
      onlyWithRoi: false,
      minDiscountPct: 0,
      minOpportunityScore: 0,
      priceMax: Math.max(p.maxPrice, 350_000),
      maxScrapedAgeDays: null,
    }));
    setSort(p.defaultSort);
    setViewMode(p.defaultView);
  }, [user]);

  const loadFeed = useCallback(
    async (
      cp?: string | null,
      opts?: {
        pins?: boolean;
        background?: boolean;
        offset?: number;
        cursor?: string | null;
        append?: boolean;
      }
    ) => {
      const cacheKey = `${FEED_CACHE_PREFIX}:${cp?.length === 5 ? cp : "national"}`;
      let showedStale = false;
      if (!opts?.background && typeof window !== "undefined") {
        try {
          const raw = sessionStorage.getItem(cacheKey);
          if (raw) {
            const cached = JSON.parse(raw) as {
              at: number;
              body: {
                items?: OppRow[];
                totalQualified?: number;
                source?: "stored" | "computed" | "escaparate" | "fallback" | "national" | "zone" | null;
                hiddenByPlan?: number;
              };
            };
            if (Date.now() - cached.at < 90_000 && (cached.body.items?.length ?? 0) > 0) {
              setItems(cached.body.items ?? []);
              setTotalQualified(cached.body.totalQualified ?? 0);
              setFeedSource(cached.body.source ?? null);
              setHiddenByPlan(cached.body.hiddenByPlan ?? 0);
              setLoading(false);
              showedStale = true;
            }
          }
        } catch {
          /* caché opcional */
        }
      }

      if (!opts?.background && !showedStale) setLoading(true);
      if (!opts?.background) {
        setLoadError(null);
        setZoneImporting(false);
        setTotalInZone(null);
      }
      try {
        const pins = opts?.pins === true;
        const offset = opts?.offset ?? 0;
        const append = opts?.append === true;
        const params = new URLSearchParams({ limit: String(FEED_LIMIT) });
        if (opts?.cursor) params.set("cursor", opts.cursor);
        else if (offset > 0) params.set("offset", String(offset));
        if (cp?.length === 5) params.set("cp", cp);
        if (!pins) params.set("pins", "0");
        let res = await fetch(`/api/opportunities?${params.toString()}`);
        if (!res.ok && res.status >= 500) {
          await new Promise((r) => setTimeout(r, 1200));
          res = await fetch(`/api/opportunities?${params.toString()}`);
        }
        const body = (await res.json()) as {
          items?: OppRow[];
          totalQualified?: number;
          source?: "stored" | "computed" | "escaparate" | "fallback" | "national" | "zone";
          error?: string;
          hiddenByPlan?: number;
          hasMore?: boolean;
          nextCursor?: string | null;
          offset?: number;
          catalogListableTotal?: number;
        };
        if (!res.ok) {
          if (!showedStale) {
            setLoadError(body.error ?? "No se pudo cargar oportunidades");
            setItems([]);
          }
          return;
        }
        const incoming = body.items ?? [];
        if (append) {
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...incoming.filter((i) => !seen.has(i.id))];
          });
        } else {
          setItems(incoming);
          setFeedCursor(null);
        }
        // (1) Navegable = contado: si hay paginación precalculada (feed_showcase), el total
        // visible es lo que de verdad se puede recorrer (totalQualified). El bruto de la tabla
        // queda solo como referencia.
        setTotalQualified(body.totalQualified ?? body.catalogListableTotal ?? 0);
        setFeedSource(body.source ?? null);
        setHiddenByPlan(body.hiddenByPlan ?? 0);
        const nextCur = body.nextCursor ?? null;
        setFeedCursor(nextCur);
        setHasMoreFeed(Boolean(body.hasMore ?? nextCur) || incoming.length >= FEED_LIMIT);
        setFeedOffset((body.offset ?? offset) + incoming.length);
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem(
              cacheKey,
              JSON.stringify({ at: Date.now(), body: { items: body.items, totalQualified: body.totalQualified, source: body.source, hiddenByPlan: body.hiddenByPlan } })
            );
          } catch {
            /* quota */
          }
        }
      } catch {
        if (!showedStale) {
          setLoadError("Error de red");
          setItems([]);
        }
      } finally {
        if (!opts?.background) setLoading(false);
      }
    },
    []
  );

  const loadZoneFeed = useCallback(
    async (
      z: ZoneContext,
      opts?: { live?: boolean; waitScrape?: boolean; silent?: boolean; append?: boolean }
    ) => {
      const append = opts?.append === true;
      if (append) setLoadingMore(true);
      else if (!opts?.silent) {
        setLoading(true);
        setLoadError(null);
        zoneNextOffsetRef.current = 0;
        setZoneHasMore(false);
      }
      const maxAgeDays = filters.maxScrapedAgeDays ?? 14;
      const offset = append ? zoneNextOffsetRef.current : 0;
      const limit = opts?.silent
        ? Math.min(400, Math.max(ZONE_PAGE, itemsLenRef.current || ZONE_PAGE))
        : ZONE_PAGE;
      try {
        const res = await fetch("/api/opportunities/zone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: z.lat,
            lng: z.lng,
            cp: z.cp ?? undefined,
            radiusM: z.radiusM,
            limit,
            offset,
            maxAgeDays,
            live: opts?.live !== false,
            waitScrape: opts?.waitScrape === true,
            chollosOnly: false,
            label: z.label,
            cpBbox: z.bbox ?? null,
          }),
        });
        const body = (await res.json()) as {
          items?: OppRow[];
          totalQualified?: number;
          opportunitiesInZone?: number;
          totalInZone?: number;
          refreshStarted?: boolean;
          stockSatisfied?: boolean;
          hasMore?: boolean;
          nextOffset?: number;
          radiusM?: number;
          cp?: string | null;
          staleRefresh?: { ageHours: number | null; refreshed: boolean } | null;
          error?: string;
        };
        if (!res.ok) {
          setLoadError(body.error ?? "No se pudo cargar la zona");
          if (!opts?.silent && !append) setItems([]);
          return;
        }
        if (append) {
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const next = [...prev];
            for (const it of body.items ?? []) {
              if (!seen.has(it.id)) next.push(it);
            }
            return next;
          });
        } else {
          setItems(body.items ?? []);
        }
        zoneNextOffsetRef.current =
          body.nextOffset ?? offset + (body.items?.length ?? 0);
        setZoneHasMore(body.hasMore === true);
        setTotalQualified(body.opportunitiesInZone ?? body.totalQualified ?? 0);
        setTotalInZone(body.totalInZone ?? null);
        /** La API puede ajustar el radio (exactitud del CP): reflejarlo en la zona activa. */
        if (body.radiusM && body.radiusM !== z.radiusM) {
          setZone((prev) => (prev ? { ...prev, radiusM: body.radiusM! } : prev));
        }
        setFeedSource("zone");
        /** Zona fría: la API refrescó antes de responder. */
        if (body.staleRefresh?.refreshed) {
          setZoneImporting(false);
        }
        const inZone = body.totalInZone ?? 0;
        const satisfied = body.stockSatisfied === true || inZone >= ZONE_STOCK_TARGET;
        setZoneImporting(Boolean(body.refreshStarted) || !satisfied);
      } catch {
        if (!opts?.silent && !append) {
          setLoadError("Error de red al cargar la zona");
          setItems([]);
        }
      } finally {
        if (append) setLoadingMore(false);
        else if (!opts?.silent) setLoading(false);
      }
    },
    [filters.maxScrapedAgeDays]
  );

  useEffect(() => {
    if (zone) void loadZoneFeed(zone, { live: true, waitScrape: false });
    else void loadFeed(activeCp, { pins: viewMode === "map" });
  }, [zone, activeCp, loadFeed, loadZoneFeed, filters.maxScrapedAgeDays, viewMode]);

  useEffect(() => {
    if (zone || !activeCp) return;
    const tick = window.setInterval(() => {
      void loadFeed(activeCp);
    }, 180_000);
    return () => window.clearInterval(tick);
  }, [zone, activeCp, loadFeed]);

  useEffect(() => {
    if (!zone || !zoneImporting) {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
      return;
    }
    let ticks = 0;
    pollRef.current = setInterval(() => {
      ticks++;
      if (ticks > 50) {
        setZoneImporting(false);
        return;
      }
      const relive = ticks % 6 === 0;
      void loadZoneFeed(zone, { live: relive, silent: true });
    }, 8000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [zone, zoneImporting, loadZoneFeed]);

  const feedSummaries = useMemo(() => {
    const m: Record<string, ListingSummary> = {};
    for (const it of items) if (it.summary) m[it.id] = it.summary;
    return m;
  }, [items]);

  const relaxedFilters = useMemo(
    (): ScanRunFilters => ({
      ...filters,
      minDiscountPct: 0,
      minOpportunityScore: 0,
      minRoiGross: 0,
      onlyWithRoi: false,
      maxScrapedAgeDays: null,
      sellerKinds: undefined,
    }),
    [filters]
  );

  const filtered = useMemo(() => {
    const piped = applyListingViewPipeline(
      items.map((it) => ({
        id: it.id,
        price: it.price,
        sqm: it.sqm,
        bedrooms: it.bedrooms,
        bathrooms: it.bathrooms,
        source_portal: it.sourcePortal,
        title: it.title,
        sourceUrl: it.sourceUrl ?? undefined,
        scrapedAt: it.scrapedAt,
        roi: it.roi,
        rentConfidence: it.rentConfidence,
        opportunityScore: it.score,
        discountPct: it.discountPct,
      })),
      filters,
      sort,
      feedSummaries
    );
    const order = new Map(piped.map((p, i) => [p.id, i]));
    return items
      .filter((it) => order.has(it.id))
      .sort((a, b) => (order.get(a.id)! ?? 0) - (order.get(b.id)! ?? 0));
  }, [items, filters, sort, feedSummaries]);

  const filteredRelaxed = useMemo(() => {
    if (filtered.length > 0) return filtered;
    const piped = applyListingViewPipeline(
      items.map((it) => ({
        id: it.id,
        price: it.price,
        sqm: it.sqm,
        bedrooms: it.bedrooms,
        bathrooms: it.bathrooms,
        source_portal: it.sourcePortal,
        title: it.title,
        sourceUrl: it.sourceUrl ?? undefined,
        scrapedAt: it.scrapedAt,
        roi: it.roi,
        rentConfidence: it.rentConfidence,
        opportunityScore: it.score,
        discountPct: it.discountPct,
      })),
      relaxedFilters,
      sort,
      feedSummaries
    );
    const order = new Map(piped.map((p, i) => [p.id, i]));
    return items
      .filter((it) => order.has(it.id))
      .sort((a, b) => (order.get(a.id)! ?? 0) - (order.get(b.id)! ?? 0));
  }, [items, relaxedFilters, sort, feedSummaries, filtered.length]);

  const filtersHidingResults = filtered.length === 0 && filteredRelaxed.length > 0;
  const displayItems = filtersHidingResults ? filteredRelaxed : filtered;

  const displayWithTeasers = useMemo(
    () => withShowcaseTeasers(displayItems, ent.previewMode && !ent.loading),
    [displayItems, ent.previewMode, ent.loading]
  );

  /** Solo el detalle del piso abierto: el feed ya trae todo lo de la tarjeta. */
  const summaryIds = useMemo(() => (selected ? [selected] : []), [selected]);

  const {
    summaries: fetchedSummaries,
    loading: summariesLoading,
    detailLoading,
  } = useListingSummaries(summaryIds, { mode: summaryMode, detailId: selected });

  const summaries = useMemo(
    () => ({ ...feedSummaries, ...fetchedSummaries }),
    [feedSummaries, fetchedSummaries]
  );

  useEffect(() => {
    if (selected && !displayItems.some((r) => r.id === selected)) setSelected(null);
  }, [displayItems, selected]);

  const onLocationPick = useCallback((hit: GeocodeHit) => {
    setLocationQuery(hit.label);
    const cp = cpFromGeocodeLabel(hit.label);
    setActiveCp(cp);
    setZone({
      lat: hit.lat,
      lng: hit.lng,
      cp,
      radiusM: radiusFromGeocodeHit(hit),
      label: hit.label,
      bbox: hit.bbox,
    });
  }, []);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  }, []);

  const returnTo = useMemo(() => {
    const fp = filtersToUrlSearchParams(filters);
    fp.set("sort", sort);
    if (activeCp) fp.set("cp", activeCp);
    if (selected) fp.set("listing", selected);
    return `/app/oportunidades?${fp.toString()}`;
  }, [filters, sort, activeCp, selected]);

  const exportCsv = useCallback(() => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Título", "Municipio", "CP", "Precio (€)", "m²", "Habitaciones", "Baños", "Descuento (%)", "Score", "ROI bruto (%)", "Renta est. (€/mes)", "Portal", "Enlace"];
    const lines = filtered.map((r) =>
      [
        r.title,
        r.city,
        r.postalCode,
        Math.round(r.price),
        r.sqm,
        r.bedrooms,
        r.bathrooms,
        r.discountPct != null ? Math.round(r.discountPct * 10) / 10 : "",
        r.score,
        r.roi != null ? Math.round(r.roi * 100) / 100 : "",
        r.rentEst != null ? Math.round(r.rentEst) : "",
        r.sourcePortal,
        r.sourceUrl,
      ]
        .map(esc)
        .join(";")
    );
    const csv = "\uFEFF" + [head.map(esc).join(";"), ...lines].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `oportunidades-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }, [filtered]);

  const selectedIndex = useMemo(
    () => (selected ? displayItems.findIndex((r) => r.id === selected) : -1),
    [selected, displayItems]
  );

  const selectedListing = useMemo((): SidePanelListing | null => {
    if (!selected) return null;
    const it = items.find((x) => x.id === selected);
    if (!it) return null;
    return {
      id: it.id,
      title: it.title,
      price: it.price,
      city: it.city,
      sourcePortal: it.sourcePortal,
      thumbnailUrl: it.thumbnailUrl,
      bedrooms: it.bedrooms,
      bathrooms: it.bathrooms,
      sqm: it.sqm,
      roi: it.roi,
      rentEst: it.rentEst,
      sourceUrl: it.sourceUrl,
      scrapedAt: it.scrapedAt,
      feedOpportunityScore: it.score,
      feedDiscountPct: it.discountPct,
      feedValuationMid: it.valuationMid,
      feedEngineV2:
        Boolean((it as { engineV2?: boolean }).engineV2) ||
        String(it.scoreVersion ?? "").startsWith("v2-"),
      feedDiscountVerified: it.discountVerified,
      feedNeedsReview: it.needsReview,
      feedDataConfidence: it.dataConfidence,
    };
  }, [selected, items]);

  const roiPins = useMemo(
    () =>
      displayWithTeasers
        // Scan: sin ROI real (null) no se pinta punto en el mapa.
        .filter((l) => l.lng != null && l.lat != null && l.roi != null)
        .map((l) => ({
          id: l.id,
          lng: l.lng as number,
          lat: l.lat as number,
          roi: l.roi,
          price: l.price,
          rentEst: l.rentEst,
          rentConfidence: l.rentConfidence,
        })),
    [displayWithTeasers]
  );

  const cardProps = (row: OppRow & { teaserLocked?: boolean }) => ({
    listingId: row.id,
    title: decodeListingTitle(row.title ?? "Inmueble"),
    city: row.city,
    postalCode: row.postalCode,
    price: row.price,
    sourcePortal: row.sourcePortal,
    thumbnailUrl: row.thumbnailUrl,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sqm: row.sqm,
    roi: row.roi,
    rentEst: row.rentEst,
    sourceUrl: row.sourceUrl,
    scrapedAt: row.scrapedAt,
    summary: summaries[row.id] ?? row.summary,
    selected: selected === row.id,
    onSelect: () => {
      setSelected(row.id);
    },
    returnTo,
    compareSelected: compareIds.includes(row.id),
    onCompareToggle: () => toggleCompare(row.id),
    teaserLocked: row.teaserLocked,
    feedOpportunityScore: row.score,
    feedDiscountPct: row.discountPct,
    feedValuationMid: row.valuationMid,
    feedEngineV2:
      Boolean((row as { engineV2?: boolean }).engineV2) ||
      String(row.scoreVersion ?? "").startsWith("v2-"),
    feedDiscountVerified: row.discountVerified,
    feedNeedsReview: row.needsReview,
    feedDataConfidence: row.dataConfidence,
  });

  const compareListings: CompareListing[] = useMemo(
    () =>
      compareIds
        .map((id) => items.find((x) => x.id === id))
        .filter((x): x is OppRow => Boolean(x))
        .map((row) => ({
          id: row.id,
          title: row.title,
          city: row.city,
          price: row.price,
          sqm: row.sqm,
          bedrooms: row.bedrooms,
          bathrooms: row.bathrooms,
          thumbnailUrl: row.thumbnailUrl,
          sourcePortal: row.sourcePortal,
          summary: summaries[row.id] ?? row.summary ?? null,
        })),
    [compareIds, items, summaries]
  );

  return (
    <AppPage>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <AppPageHeader
        title="Oportunidades"
        description="Busca un código postal o barrio en España; importamos anuncios en vivo para esa zona."
        actions={
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            disabled={compareIds.length < 2}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink transition hover:border-lime/60 disabled:opacity-40"
          >
            Comparar{compareIds.length > 0 ? ` (${compareIds.length})` : ""}
          </button>
        }
        meta={
          !loading && (zone || activeCp) ? (
            <span className="text-ink-muted">
              {zone?.label ?? (activeCp ? `CP ${activeCp}` : "Tu zona")} · anuncios en vivo
            </span>
          ) : null
        }
      />

      <OpportunityFeedToolbar
        filters={filters}
        onChange={setFilters}
        sort={sort}
        onSortChange={setSort}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        locationQuery={locationQuery}
        onLocationQueryChange={setLocationQuery}
        onLocationPick={onLocationPick}
        activeCp={activeCp}
        onClearCp={() => {
          setActiveCp(null);
          setZone(null);
          setLocationQuery("");
          setZoneImporting(false);
          setTotalInZone(null);
        }}
        matchedCount={displayItems.length}
        catalogTotal={zone ? (totalInZone ?? items.length) : items.length}
        zoneImporting={zoneImporting}
        onRefreshZone={
          zone
            ? () => void loadZoneFeed(zone, { live: true, waitScrape: true })
            : undefined
        }
        loading={loading}
        advancedOpen={advancedOpen}
        onAdvancedOpenChange={setAdvancedOpen}
        zoneLabel={zone?.label ?? null}
        onApplyView={(v) => {
          setFilters({ ...defaultOportunidadFilters(), ...v.filters });
          setSort(v.sort);
          setViewMode(v.view);
        }}
        onExport={exportCsv}
        canExport={ent.canExportListings}
        zoneCpNote={
          zone && zone.cp
            ? `CP ${zone.cp} · ${Math.round(zone.radiusM / 1000)} km a la redonda`
            : zone
              ? `Área · ${Math.round(zone.radiusM / 1000)} km a la redonda`
              : null
        }
        hideCatalogTotal={!zone && !activeCp}
        onReset={() => {
          setFilters(defaultOportunidadFilters());
          setSort("score_desc");
          setAdvancedOpen(false);
        }}
      />
      <OpportunityQuickChips filters={filters} onChange={setFilters} />

      {hiddenByPlan > 0 && (
        <div className="px-4 pb-3 lg:px-8">
          <PaywallCard
            compact
            title="Más oportunidades en planes de pago"
            description={`En vista previa solo mostramos ${ent.showcaseLimit ?? 10} inmuebles. Hay al menos ${hiddenByPlan.toLocaleString("es-ES")} más en el catálogo nacional.`}
            primaryLabel="Desbloquear escaparate completo"
          />
        </div>
      )}

      <AppPageBody wide>
          {loadError && (
            <p className="mb-4 rounded-xl border border-line bg-raised px-4 py-3 text-sm text-ink">
              {loadError}
            </p>
          )}

          {loading && (
            <>
              <InlineProgress
                messages={[
                  "Cargando el escaparate nacional…",
                  "Ordenando por score y rentabilidad…",
                ]}
              />
              <OpportunityFeedSkeleton count={20} />
            </>
          )}

          {!loading && filtered.length === 0 && !loadError && !zone && !activeCp && (
            <AppEmptyState
              title="No hay escaparate cargado"
              description="No se pudo precargar el catálogo nacional. Escribe un CP de 5 dígitos (ej. 04638) para importar anuncios de esa zona."
            />
          )}

          {!loading && filtered.length === 0 && !loadError && (zone || activeCp) && (
            <AppEmptyState
              title="Sin resultados con estos criterios"
              description="Relaja descuento, score o antigüedad en los filtros, o amplía la zona de búsqueda."
              action={
                <AppPillButton
                  onClick={() => {
                    setFilters(defaultOportunidadFilters());
                    setSort("score_desc");
                    setAdvancedOpen(false);
                  }}
                >
                  Restablecer filtros
                </AppPillButton>
              }
            />
          )}

          {filtersHidingResults && !loading && (
            <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-ink">
              Los filtros activos ocultan todo el catálogo cargado. Mostramos resultados con criterios ampliados; puedes
              pulsar «Limpiar filtros» para afinar de nuevo.
            </p>
          )}

          {!loading && viewMode === "map" && displayItems.length > 0 && (
            <div className="relative mb-6 h-[min(72vh,680px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <RoiScanMap
                pins={roiPins}
                selectedId={selected}
                onSelectPin={setSelected}
                maxPins={200}
                className="absolute inset-0 h-full w-full"
              />
            </div>
          )}

          {!loading && viewMode !== "map" && displayItems.length > 0 && (
            <div
              className={
                viewMode === "grid"
                  ? selected
                    ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3"
                    : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                  : "mx-auto flex max-w-4xl flex-col gap-3"
              }
            >
              {displayWithTeasers.map((row) =>
                viewMode === "grid" ? (
                  <RadarOpportunityCard key={row.id} {...cardProps(row)} />
                ) : (
                  <RadarOpportunityListRow key={row.id} {...cardProps(row)} />
                )
              )}
            </div>
          )}

          {!loading && zone && zoneHasMore && viewMode !== "map" && (
            <div className="mt-8 flex justify-center">
              <AppPillButton
                disabled={loadingMore}
                onClick={() => void loadZoneFeed(zone, { live: false, append: true })}
              >
                {loadingMore ? "Cargando…" : "Cargar más en esta zona"}
              </AppPillButton>
            </div>
          )}

          {!loading && !zone && hasMoreFeed && viewMode !== "map" && (
            <div className="mt-8 flex justify-center">
              <AppPillButton
                onClick={() =>
                  void loadFeed(activeCp, {
                    cursor: feedCursor,
                    offset: feedCursor ? 0 : feedOffset,
                    append: true,
                    pins: false,
                  })
                }
              >
                Cargar más pisos
              </AppPillButton>
            </div>
          )}
      </AppPageBody>
      </div>

      {selected && selectedListing && (
        <ListingQuickView
          listing={selectedListing}
          summary={summaries[selected] ?? null}
          summaryLoading={detailLoading && !summaries[selected]}
          onClose={() => setSelected(null)}
          onPrev={selectedIndex > 0 ? () => setSelected(displayItems[selectedIndex - 1]!.id) : undefined}
          onNext={
            selectedIndex >= 0 && selectedIndex < displayItems.length - 1
              ? () => setSelected(displayItems[selectedIndex + 1]!.id)
              : undefined
          }
          position={selectedIndex >= 0 ? `${selectedIndex + 1} de ${displayItems.length}` : null}
        />
      )}

      {compareOpen && compareListings.length >= 2 && (
        <ListingCompare
          listings={compareListings}
          onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </AppPage>
  );
}

export default function OportunidadesPage() {
  return (
    <Suspense
      fallback={
        <AppPage>
          <div className="border-b border-line bg-surface px-8 py-6">
            <div className="h-8 w-48 animate-pulse rounded bg-raised" />
          </div>
          <div className="flex-1 p-8">
            <OpportunityFeedSkeleton />
          </div>
        </AppPage>
      }
    >
      <OportunidadesPageContent />
    </Suspense>
  );
}
