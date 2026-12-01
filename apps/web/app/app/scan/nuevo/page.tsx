"use client";

import { AffordabilityCard } from "@/components/investment/AffordabilityCard";
import { RoiScanMap } from "@/components/map/RoiScanMapLazy";
import { ScanRunProgress } from "@/components/scan/ScanRunProgress";
import { MapListingDetailModal } from "@/components/map/MapListingDetailModal";
import { ScanHistoryPanel } from "@/components/scan/ScanHistoryPanel";
import { ScanWizardSteps } from "@/components/scan/ScanWizardSteps";
import { Badge } from "@/components/ui/Badge";
import { RangeField } from "@/components/ui/RangeField";
import { circleAreaKm2, circlePolygon } from "@/lib/map/circle-polygon";
import { pointInScanPolygon } from "@/lib/map/point-in-polygon";
import { SPAIN_VIEW } from "@/lib/map/spain-bounds";
import {
  SCAN_OPERATIONS,
  scanOperationUsesRoi,
  type ScanOperation,
} from "@/lib/investment/operations";
import {
  bathroomFilterFromToggles,
  bedroomFilterFromRooms,
} from "@/lib/scan/bedroom-filter";
import {
  defaultPortalToggles,
  SCAN_PORTALS,
  selectedPortals,
} from "@/lib/scan/portal-options";
import { DEMO_POLYGON } from "@/lib/scan/demo-polygon";
import type { ScanPolygon } from "@/lib/scan/types";
import { maxPurchasePriceFromCash } from "@pi/roi-engine";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SpainLocationSearch } from "@/components/location/SpainLocationSearch";
import {
  explorarHrefFromFilters,
  filtersFromUrlSearchParams,
  oportunidadesHrefFromFilters,
} from "@/lib/filters/url-sync";
import { scanZoneFromWizard } from "@/lib/scan/scan-zone-url";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { SPAIN_BBOX } from "@/lib/map/spain-bounds";
import { PaywallCard } from "@/components/platform/PaywallCard";
import { markOnboardingStep } from "@/lib/platform/mark-onboarding-step";
import { usePaywallModal } from "@/components/platform/PaywallModalProvider";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

type MapListingPin = {
  id: string;
  lng: number;
  lat: number;
  roi: number | null;
  price: number;
  title?: string | null;
  city?: string | null;
  source?: string | null;
  sourceUrl?: string | null;
  thumbnailUrl?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqm?: number | null;
  rentEst?: number | null;
};
type GeocodeHit = { label: string; lat: number; lng: number; bbox: [number, number, number, number] | null };

function cpFromGeocodeLabel(label: string | null | undefined): string | null {
  if (!label) return null;
  return /CP\s*(\d{5})/i.exec(label)?.[1] ?? null;
}

function isLngLatInSpain(lng: number, lat: number): boolean {
  return (
    lng >= SPAIN_BBOX.minLng &&
    lng <= SPAIN_BBOX.maxLng &&
    lat >= SPAIN_BBOX.minLat &&
    lat <= SPAIN_BBOX.maxLat
  );
}

function geolocationErrorMessage(code: number): string {
  if (code === 1) return "Permiso de ubicación denegado. Actívalo en ajustes del navegador.";
  if (code === 2) return "No se pudo determinar la posición.";
  if (code === 3) return "Tiempo de espera agotado. Vuelve a intentarlo.";
  return "No se pudo obtener tu ubicación.";
}

type FilterMode = "entry_budget" | "price_range";
type PanelTab = "search" | "history";
type ZoneMode = "search" | "draw" | "near";

export default function NewScanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center p-8 text-sm text-ink-muted">
          Cargando asistente de scan…
        </div>
      }
    >
      <NewScanPageContent />
    </Suspense>
  );
}

function NewScanPageContent() {
  const ent = useEntitlements();
  const { openPaywall } = usePaywallModal();
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlFiltersReady = useRef(false);
  const [panelTab, setPanelTab] = useState<PanelTab>("search");
  const [zoneMode, setZoneMode] = useState<ZoneMode>("search");
  const [step, setStep] = useState(0);
  const [pins, setPins] = useState<MapListingPin[]>([]);
  const [polygon, setPolygon] = useState<ScanPolygon | null>(null);
  const [query, setQuery] = useState("");
  const [placeLabel, setPlaceLabel] = useState<string | null>(null);
  const [center, setCenter] = useState<{ lng: number; lat: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(2);
  const [locating, setLocating] = useState(false);
  const [flyTo, setFlyTo] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [operation, setOperation] = useState<ScanOperation>("buy_to_rent");
  const [filterMode, setFilterMode] = useState<FilterMode>("price_range");
  const [leverage, setLeverage] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [rooms, setRooms] = useState({
    studio: false,
    r1: true,
    r2: true,
    r3: true,
    r4: true,
  });
  const [finance, setFinance] = useState({
    entryBudget: 50_000,
    downPct: 20,
    taxPct: 7.7,
    ratePct: 2,
    years: 20,
    priceMin: 100_000,
    priceMax: 350_000,
  });
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(true);
  const [bathrooms, setBathrooms] = useState({
    b1: true,
    b2: true,
    b3: true,
    b4: true,
  });
  const [sqmMin, setSqmMin] = useState(20);
  const [sqmMax, setSqmMax] = useState(200);
  const [portalToggles, setPortalToggles] = useState(defaultPortalToggles);
  const [minRoiGross, setMinRoiGross] = useState(0);
  const [onlyWithRoi, setOnlyWithRoi] = useState(false);
  const visibleBboxRef = useRef<[number, number, number, number] | null>(null);
  const polygonRef = useRef(polygon);
  polygonRef.current = polygon;
  const stepRef = useRef(step);
  stepRef.current = step;
  const pickPlaceRef = useRef<(hit: GeocodeHit) => void>(() => {});

  const zoneReady = Boolean(center && polygon);
  const areaKm2 = useMemo(() => circleAreaKm2(radiusKm), [radiusKm]);
  const maxPriceFromBudget = useMemo(
    () =>
      maxPurchasePriceFromCash({
        cashBudget: finance.entryBudget,
        downPaymentPct: finance.downPct,
        transferTaxPct: finance.taxPct,
      }),
    [finance.entryBudget, finance.downPct, finance.taxPct]
  );
  const effectivePriceMax =
    filterMode === "entry_budget"
      ? Math.min(Math.round(maxPriceFromBudget), finance.priceMax)
      : finance.priceMax;
  const effectivePriceMin =
    filterMode === "entry_budget" ? Math.max(0, finance.priceMin) : finance.priceMin;
  const bedroomFilter = useMemo(() => bedroomFilterFromRooms(rooms), [rooms]);
  const bathroomFilter = useMemo(() => bathroomFilterFromToggles(bathrooms), [bathrooms]);
  const bedroomsMin = bedroomFilter.bedroomsMin;
  const usesRoi = scanOperationUsesRoi(operation);

  const wizardViewFilters = useMemo((): ScanRunFilters => {
    return {
      priceMin: effectivePriceMin,
      priceMax: effectivePriceMax,
      bedroomsMin,
      allowedBedrooms: bedroomFilter.allowedBedrooms,
      bedroomsMinPlus: bedroomFilter.bedroomsMinPlus,
      allowedBathrooms: bathroomFilter.allowedBathrooms,
      bathroomsMinPlus: bathroomFilter.bathroomsMinPlus,
      sqmMin,
      sqmMax,
      sourcePortals: selectedPortals(portalToggles),
      minRoiGross: usesRoi ? minRoiGross : undefined,
      onlyWithRoi: usesRoi ? onlyWithRoi : false,
    };
  }, [
    effectivePriceMin,
    effectivePriceMax,
    bedroomsMin,
    bedroomFilter,
    bathroomFilter,
    sqmMin,
    sqmMax,
    portalToggles,
    usesRoi,
    minRoiGross,
    onlyWithRoi,
  ]);

  const scanZoneForLinks = useMemo(
    () =>
      scanZoneFromWizard({
        center,
        polygon,
        radiusKm,
        placeLabel,
        zoneMode,
      }),
    [center, polygon, radiusKm, placeLabel, zoneMode]
  );

  const oportunidadesFromScanHref = useMemo(
    () =>
      oportunidadesHrefFromFilters(wizardViewFilters, {
        cp: cpFromGeocodeLabel(placeLabel),
        zone: scanZoneForLinks,
      }),
    [wizardViewFilters, placeLabel, scanZoneForLinks]
  );

  const explorarFromScanHref = useMemo(
    () =>
      explorarHrefFromFilters(wizardViewFilters, {
        cp: cpFromGeocodeLabel(placeLabel),
        zone: scanZoneForLinks,
      }),
    [wizardViewFilters, placeLabel, scanZoneForLinks]
  );

  useEffect(() => {
    if (!center) return;
    setPolygon(circlePolygon(center.lng, center.lat, radiusKm));
  }, [center, radiusKm]);

  useEffect(() => {
    if (urlFiltersReady.current) return;
    urlFiltersReady.current = true;
    const fromUrl = filtersFromUrlSearchParams(searchParams);
    if (fromUrl.priceMin != null && fromUrl.priceMin > 0) {
      setFinance((f) => ({ ...f, priceMin: fromUrl.priceMin! }));
    }
    if (fromUrl.priceMax != null && fromUrl.priceMax > 0 && fromUrl.priceMax < 2_000_000) {
      setFinance((f) => ({ ...f, priceMax: fromUrl.priceMax! }));
      setFilterMode("price_range");
    }
    if (fromUrl.minRoiGross != null && fromUrl.minRoiGross > 0) {
      setMinRoiGross(fromUrl.minRoiGross);
    }
    if (fromUrl.onlyWithRoi) setOnlyWithRoi(true);
    if (searchParams.get("notify") === "1") setNotifyEmail(true);

    const cp = searchParams.get("cp")?.replace(/\D/g, "").slice(0, 5);
    const q = cp ?? searchParams.get("q")?.trim();
    if (!q) return;

    void (async () => {
      setQuery(q);
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { results?: GeocodeHit[] };
      const hit = data.results?.[0];
      if (!hit) return;
      pickPlaceRef.current(hit);
    })();
  }, [searchParams]);

  const loadMap = useCallback(async (bbox: [number, number, number, number]) => {
    if (stepRef.current > 3) return;
    visibleBboxRef.current = bbox;
    const [minLng, minLat, maxLng, maxLat] = bbox;
    const res = await fetch(
      `/api/map/listings?minLng=${minLng}&minLat=${minLat}&maxLng=${maxLng}&maxLat=${maxLat}`
    );
    if (!res.ok) return;
    const data = (await res.json()) as { features: MapListingPin[] };
    let next = data.features ?? [];
    const poly = polygonRef.current;
    if (poly && stepRef.current >= 1) {
      next = next.filter((p) => pointInScanPolygon(p.lng, p.lat, poly));
    }
    setPins((prev) => {
      if (prev.length === next.length && prev.every((p, i) => p.id === next[i]?.id)) return prev;
      return next;
    });
  }, []);

  useEffect(() => {
    if (!polygon || step < 1) return;
    setPins((prev) => {
      const filtered = prev.filter((p) => pointInScanPolygon(p.lng, p.lat, polygon));
      return filtered.length === prev.length ? prev : filtered;
    });
    const bbox = visibleBboxRef.current;
    if (bbox) void loadMap(bbox);
  }, [polygon, step, loadMap]);

  const polygonFitKey = useMemo(
    () => (center ? `${center.lng.toFixed(5)},${center.lat.toFixed(5)}` : null),
    [center]
  );

  const applyScanCenter = useCallback((lng: number, lat: number, label?: string) => {
    setCenter({ lng, lat });
    setPolygon(circlePolygon(lng, lat, radiusKm));
    if (label) setPlaceLabel(label);
    else setPlaceLabel("Zona señalada en mapa");
  }, [radiusKm]);

  const useCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      alert("Tu navegador no soporta geolocalización.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lng = pos.coords.longitude;
        const lat = pos.coords.latitude;
        setLocating(false);
        if (!isLngLatInSpain(lng, lat)) {
          alert("Tu ubicación está fuera del mapa de España. Usa «Buscar zona» o clic en el mapa.");
          return;
        }
        setZoneMode("near");
        setSelectedPinId(null);
        applyScanCenter(lng, lat, "Cerca de mí");
        setFlyTo({ center: [lng, lat], zoom: 14 });
      },
      (err) => {
        setLocating(false);
        alert(geolocationErrorMessage(err.code));
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 }
    );
  }, [applyScanCenter]);

  const onCircleDrawn = useCallback(
    (lng: number, lat: number, rKm: number) => {
      setSelectedPinId(null);
      setRadiusKm(rKm);
      setCenter({ lng, lat });
      setPolygon(circlePolygon(lng, lat, rKm));
      setPlaceLabel("Zona dibujada en mapa");
      setZoneMode("draw");
      setFlyTo({ center: [lng, lat], zoom: Math.min(15, 11 + Math.log2(rKm + 1)) });
    },
    []
  );

  if (ent.loading) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-sm text-ink-muted">
        Cargando scan…
      </div>
    );
  }

  if (!ent.loggedIn) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <PaywallCard
          title="Inicia sesión para usar el scan"
          description="El plan Gratis incluye 1 scan al mes y acceso a oportunidades con límites. El análisis IA y las fichas completas son de pago."
          primaryHref={`/iniciar-sesion?next=${encodeURIComponent("/app/scan/nuevo")}`}
          primaryLabel="Iniciar sesión"
          secondaryHref="/registro"
          secondaryLabel="Crear cuenta gratis"
        />
      </div>
    );
  }

  if (ent.loggedIn && ent.scansRemaining === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <PaywallCard
          title="Límite de scan alcanzado"
          description={`Tu plan ${ent.planName} permite ${ent.scansLimit ?? 1} scan al mes. Ya has usado ${ent.scansUsed ?? ent.scansLimit}.`}
          primaryHref="/app/premium?plan=starter"
          primaryLabel="Ampliar plan"
          secondaryHref="/app/oportunidades"
          secondaryLabel="Ver oportunidades"
        />
      </div>
    );
  }

  function pickPlace(hit: GeocodeHit) {
    const cp = cpFromGeocodeLabel(hit.label);
    setQuery(cp ?? hit.label.split(",")[0] ?? hit.label);
    setSelectedPinId(null);
    applyScanCenter(hit.lng, hit.lat, hit.label);
    const zoom = hit.bbox
      ? Math.min(
          15,
          Math.max(11, 13 - Math.log2(Math.max(hit.bbox[2] - hit.bbox[0], hit.bbox[3] - hit.bbox[1]) * 80))
        )
      : 13;
    setFlyTo({ center: [hit.lng, hit.lat], zoom });
  }

  pickPlaceRef.current = pickPlace;

  async function startScan() {
    markOnboardingStep("scan");
    setLoading(true);
    try {
      const zone = polygon ?? DEMO_POLYGON;
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          polygon: zone,
          operation,
          filters: {
            priceMin: effectivePriceMin,
            priceMax: effectivePriceMax,
            bedroomsMin,
            allowedBedrooms: bedroomFilter.allowedBedrooms,
            bedroomsMinPlus: bedroomFilter.bedroomsMinPlus,
            allowedBathrooms: bathroomFilter.allowedBathrooms,
            bathroomsMinPlus: bathroomFilter.bathroomsMinPlus,
            sqmMin,
            sqmMax,
            sourcePortals: selectedPortals(portalToggles),
            minRoiGross: usesRoi ? minRoiGross : undefined,
            onlyWithRoi: usesRoi ? onlyWithRoi : false,
            rooms,
            bathrooms,
            filterMode,
            leverage,
            notifyEmail,
            finance,
            radiusKm,
            center,
            placeLabel: placeLabel ?? undefined,
            zoneMode,
          },
        }),
      });
      const body = (await res.json()) as { scanId?: string; error?: string };
      if (!res.ok || !body.scanId) {
        alert(body.error ?? "Error al crear scan");
        return;
      }
      router.push(`/app/scan/${body.scanId}`);
    } catch {
      alert("Error de red al crear el scan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      <aside className="flex min-h-0 w-full max-w-[440px] shrink-0 flex-col border-r border-line bg-surface lg:w-[440px]">
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Radar</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Encuentra propiedades por debajo de su valor y con rentabilidad real en cualquier zona de España.
          </p>
          <div className="mt-4 flex rounded-xl border border-line bg-deep p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPanelTab("search")}
              className={`flex-1 rounded-lg py-2 transition ${
                panelTab === "search" ? "bg-raised text-white" : "text-ink-muted"
              }`}
            >
              Búsqueda
            </button>
            <button
              type="button"
              onClick={() => setPanelTab("history")}
              className={`flex-1 rounded-lg py-2 transition ${
                panelTab === "history" ? "bg-raised text-white" : "text-ink-muted"
              }`}
            >
              Historial
            </button>
          </div>
          {panelTab === "search" && (
            <div className="mt-4">
              <ScanWizardSteps step={step} />
            </div>
          )}
          {panelTab === "history" && (
            <div className="mt-6">
              <ScanHistoryPanel />
            </div>
          )}

          {panelTab === "search" && step === 0 && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-deep px-3 py-2 text-sm">
                  España · EUR (€)
                </div>
                <div className="rounded-lg border border-line px-3 py-2 text-xs text-ink-muted">
                  Fuentes: kelify · pisos.com · Hipoges · Solvia · Fotocasa · habitaclia
                </div>
              </div>
              <p className="text-sm text-ink-muted">¿Dónde buscas?</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-deep p-1">
                {(
                  [
                    ["search", "Buscar zona"],
                    ["draw", "Dibujar"],
                    ["near", "Cerca de mí"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (mode === "draw" && !ent.canDrawScanZone) {
                        openPaywall("scan_draw_zone");
                        return;
                      }
                      if (mode === "near" && !ent.canUseScanNearMe) {
                        openPaywall("scan_near_me");
                        return;
                      }
                      setZoneMode(mode);
                    }}
                    className={`rounded-lg px-2 py-2 text-[11px] font-semibold ${
                      zoneMode === mode ? "bg-raised text-white" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                    {mode !== "search" && !ent.isPaid && (
                      <span className="ml-1 text-[9px] text-lime">Plus</span>
                    )}
                  </button>
                ))}
              </div>
              {zoneMode === "search" && (
                <>
                  <p className="text-xs text-ink-muted">
                    CP o barrio, <strong className="text-ink">clic en el mapa</strong> o pin del inventario.
                  </p>
                  <SpainLocationSearch value={query} onChange={setQuery} onPick={pickPlace} />
                </>
              )}
              {zoneMode === "draw" && (
                <p className="rounded-lg border border-lime/30 bg-lime/10 px-3 py-2 text-xs text-lime">
                  En el mapa: pulsación larga en el centro y arrastra hasta el borde del círculo. Suelta para confirmar.
                </p>
              )}
              {zoneMode === "near" && (
                <button
                  type="button"
                  disabled={locating}
                  className="w-full rounded-lg border border-line bg-surface py-2.5 text-sm font-medium disabled:opacity-60"
                  onClick={useCurrentLocation}
                >
                  {locating ? "Obteniendo ubicación…" : "Usar mi ubicación actual"}
                </button>
              )}
              {placeLabel && (
                <p className="rounded-lg border border-line bg-deep px-3 py-2 text-sm text-ink">
                  {placeLabel} · ~{areaKm2.toFixed(1)} km² (radio {radiusKm} km)
                </p>
              )}
              {selectedPinId && (
                <p className="rounded-lg border border-mint/40 bg-mint/12 px-3 py-2 text-xs text-mint">
                  Ficha abierta en el mapa — clic en el mapa para mover el centro del scan.
                </p>
              )}
              {radiusKm < 2 && (
                <p className="text-xs text-ink-muted">
                  Recomendado ≥ 2 km para importar cientos de ventas del barrio.
                </p>
              )}
              <RangeField
                label="Tamaño del área (radio)"
                value={radiusKm}
                min={0.8}
                max={5}
                step={0.2}
                suffix=" km"
                onChange={setRadiusKm}
              />
              <div className="flex flex-wrap gap-2">
                {[1.5, 2, 2.5, 3].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRadiusKm(r)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      Math.abs(radiusKm - r) < 0.05
                        ? "border-lime bg-raised text-white"
                        : "border-line bg-surface text-ink-muted hover:border-line"
                    }`}
                  >
                    {r} km
                  </button>
                ))}
              </div>
              {!center && (
                <p className="rounded-lg border border-dashed border-line px-3 py-2 text-xs text-ink-muted">
                  Elige ubicación para continuar (buscador, mapa o pin).
                </p>
              )}
              <button
                type="button"
                disabled={!zoneReady}
                onClick={() => setStep(1)}
                className="w-full rounded-lg bg-raised py-3 text-sm font-semibold text-white disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}

          {panelTab === "search" && step === 1 && (
            <div className="mt-6 space-y-3">
              <p className="text-sm font-medium text-ink">Operación — elige estrategia</p>
              <div className="flex flex-wrap gap-2">
                {SCAN_OPERATIONS.map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    disabled={!op.enabled}
                    onClick={() => op.enabled && setOperation(op.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                      operation === op.id
                        ? "border-lime bg-raised text-white"
                        : op.enabled
                          ? "border-line bg-surface text-ink hover:border-lime"
                          : "cursor-not-allowed border-line text-ink-muted"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
              <p className="rounded-lg bg-deep p-3 text-sm text-ink-muted">
                {SCAN_OPERATIONS.find((o) => o.id === operation)?.description}
              </p>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setStep(0)} className="flex-1 rounded-lg border py-2.5 text-sm">
                  Atrás
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 rounded-lg bg-raised py-2.5 text-sm font-semibold text-white"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}

          {panelTab === "search" && step === 2 && (
            <div className="mt-6 space-y-5">
              <p className="text-sm text-ink-muted">
                {usesRoi
                  ? "Precio, tamaño y financiación. ROI bruto sobre alquiler estimado; con apalancamiento, también cash-on-cash."
                  : "Precio y características del inmueble. Listado por precio — sin estimación de alquiler."}
              </p>

              <RangeField
                label="Precio de compra (máx.)"
                value={filterMode === "price_range" ? finance.priceMax : effectivePriceMax}
                min={50_000}
                max={1_500_000}
                step={5_000}
                suffix=" €"
                onChange={(v) => {
                  setFilterMode("price_range");
                  setFinance((f) => ({ ...f, priceMax: v }));
                }}
              />
              <RangeField
                label="Precio de compra (mín.)"
                value={effectivePriceMin}
                min={0}
                max={Math.max(50_000, finance.priceMax)}
                step={5_000}
                suffix=" €"
                onChange={(v) => {
                  setFilterMode("price_range");
                  setFinance((f) => ({ ...f, priceMin: v }));
                }}
              />

              <div>
                <p className="mb-2 text-sm font-medium">Habitaciones</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["studio", "Estudio"],
                      ["r1", "1 hab."],
                      ["r2", "2 hab."],
                      ["r3", "3 hab."],
                      ["r4", "4+ hab."],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs has-[:checked]:border-lime has-[:checked]:bg-raised has-[:checked]:text-white"
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={rooms[key]}
                        onChange={(e) => setRooms((r) => ({ ...r, [key]: e.target.checked }))}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMoreFiltersOpen((o) => !o)}
                className="flex w-full items-center justify-between rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink"
              >
                Más filtros
                <span className="text-ink-muted">{moreFiltersOpen ? "▾" : "▸"}</span>
              </button>

              {moreFiltersOpen && (
                <div className="space-y-4 rounded-lg border border-line bg-raised p-3">
                  <div>
                    <p className="mb-2 text-sm font-medium">Baños</p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ["b1", "1 baño"],
                          ["b2", "2 baños"],
                          ["b3", "3 baños"],
                          ["b4", "4+ baños"],
                        ] as const
                      ).map(([key, label]) => (
                        <label
                          key={key}
                          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs has-[:checked]:border-lime has-[:checked]:bg-raised has-[:checked]:text-white"
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={bathrooms[key]}
                            onChange={(e) =>
                              setBathrooms((b) => ({ ...b, [key]: e.target.checked }))
                            }
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </div>
                  <RangeField
                    label="Tamaño mínimo"
                    value={sqmMin}
                    min={15}
                    max={400}
                    step={5}
                    suffix=" m²"
                    onChange={setSqmMin}
                  />
                  <RangeField
                    label="Tamaño máximo"
                    value={sqmMax}
                    min={sqmMin}
                    max={800}
                    step={5}
                    suffix=" m²"
                    onChange={setSqmMax}
                  />
                  <div>
                    <p className="mb-2 text-sm font-medium">Portales</p>
                    <div className="flex flex-wrap gap-2">
                      {SCAN_PORTALS.map((p) => (
                        <label
                          key={p.id}
                          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs has-[:checked]:border-lime has-[:checked]:bg-raised has-[:checked]:text-white"
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={portalToggles[p.id]}
                            onChange={(e) =>
                              setPortalToggles((t) => ({ ...t, [p.id]: e.target.checked }))
                            }
                          />
                          {p.label}
                        </label>
                      ))}
                    </div>
                  </div>
                  {usesRoi && (
                    <>
                      <RangeField
                        label="ROI bruto mínimo"
                        value={minRoiGross}
                        min={0}
                        max={15}
                        step={0.5}
                        suffix=" %"
                        onChange={setMinRoiGross}
                      />
                      <label className="flex items-center gap-2 text-xs text-ink-muted">
                        <input
                          type="checkbox"
                          checked={onlyWithRoi}
                          onChange={(e) => setOnlyWithRoi(e.target.checked)}
                          className="h-4 w-4 accent-neutral-950"
                        />
                        Solo inmuebles con alquiler estimado
                      </label>
                    </>
                  )}
                </div>
              )}

              {usesRoi && (
                <>
              <label className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
                <span className="text-sm font-medium">Usar apalancamiento (hipoteca)</span>
                <input
                  type="checkbox"
                  checked={leverage}
                  onChange={(e) => setLeverage(e.target.checked)}
                  className="h-4 w-4 accent-neutral-950"
                />
              </label>
              {!leverage && (
                <p className="text-xs text-ink-muted">
                  ROI calculado sobre inversión en efectivo (entrada + impuestos de compra).
                </p>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium">Modo de filtro</p>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="filterMode"
                    checked={filterMode === "entry_budget"}
                    onChange={() => setFilterMode("entry_budget")}
                  />
                  Modo alcance de entrada (presupuesto efectivo)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="filterMode"
                    checked={filterMode === "price_range"}
                    onChange={() => setFilterMode("price_range")}
                  />
                  Modo rango de precio de compra
                </label>
              </div>

              {filterMode === "entry_budget" ? (
                <>
                  <RangeField
                    label="Tu presupuesto de entrada (efectivo)"
                    value={finance.entryBudget}
                    min={10_000}
                    max={500_000}
                    step={5_000}
                    suffix="€"
                    onChange={(v) => setFinance((f) => ({ ...f, entryBudget: v }))}
                  />
                  <RangeField
                    label="Porcentaje de entrada"
                    value={finance.downPct}
                    min={10}
                    max={100}
                    step={1}
                    suffix="%"
                    hint="Capital propio sobre el precio de compra."
                    onChange={(v) => setFinance((f) => ({ ...f, downPct: v }))}
                  />
                  <RangeField
                    label="Impuestos compra (ITP / similar)"
                    value={finance.taxPct}
                    min={0}
                    max={15}
                    step={0.1}
                    suffix="%"
                    onChange={(v) => setFinance((f) => ({ ...f, taxPct: v }))}
                  />
                  {leverage && (
                    <>
                      <RangeField
                        label="Tipo interés hipoteca"
                        value={finance.ratePct}
                        min={0}
                        max={10}
                        step={0.1}
                        suffix="%"
                        onChange={(v) => setFinance((f) => ({ ...f, ratePct: v }))}
                      />
                      <RangeField
                        label="Plazo hipoteca"
                        value={finance.years}
                        min={5}
                        max={35}
                        step={1}
                        suffix=" años"
                        onChange={(v) => setFinance((f) => ({ ...f, years: v }))}
                      />
                    </>
                  )}
                  <AffordabilityCard
                    cashBudget={finance.entryBudget}
                    downPct={finance.downPct}
                    taxPct={finance.taxPct}
                    ratePct={finance.ratePct}
                    years={finance.years}
                    leverage={leverage}
                  />
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-ink-muted">
                    Solo se incluirán anuncios entre el precio mín. y máx. (venta en portales).
                  </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-ink-muted">
                    Precio mín.
                    <input
                      type="number"
                      value={finance.priceMin}
                      onChange={(e) => {
                        setFilterMode("price_range");
                        setFinance((f) => ({ ...f, priceMin: Number(e.target.value) }));
                      }}
                      className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs text-ink-muted">
                    Precio máx.
                    <input
                      type="number"
                      value={finance.priceMax}
                      onChange={(e) => {
                        setFilterMode("price_range");
                        setFinance((f) => ({ ...f, priceMax: Number(e.target.value) }));
                      }}
                      className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"
                    />
                  </label>
                </div>
                </div>
              )}
                </>
              )}

              <label className="flex items-center gap-2 text-xs text-ink-muted">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.checked)}
                />
                Avísame por correo cuando termine (requiere cuenta con email y Resend en prod)
              </label>

              <p className="text-xs text-ink-muted">
                Scan: {effectivePriceMin.toLocaleString("es-ES")}–
                {effectivePriceMax.toLocaleString("es-ES")} € · {sqmMin}–{sqmMax} m² · dorm.{" "}
                {bedroomsMin}+
                {usesRoi && minRoiGross > 0 ? ` · ROI ≥ ${minRoiGross}%` : ""}
              </p>
              <p className="text-xs">
                <Badge tone="success">kelify</Badge>{" "}
                <Badge tone="success">pisos.com</Badge>{" "}
                <Badge tone="success">Hipoges</Badge>{" "}
                <Badge tone="success">Solvia</Badge>{" "}
                <Badge tone="success">Fotocasa</Badge>{" "}
                <Badge tone="success">habitaclia</Badge>
              </p>

              <div className="flex gap-2">
                <button type="button" onClick={() => setStep(1)} className="flex-1 rounded-lg border py-2.5 text-sm">
                  Atrás
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={startScan}
                  className="flex-1 rounded-lg bg-raised py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {loading ? "Iniciando…" : "Buscar"}
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 space-y-2 text-center text-xs">
            <Link
              href={oportunidadesFromScanHref}
              className="block rounded-lg bg-raised py-2.5 text-sm font-semibold text-white hover:bg-raised"
            >
              Ver oportunidades marcadas →
            </Link>
            <Link href={explorarFromScanHref} className="font-medium text-ink-muted underline">
              Explorar inventario en mapa
            </Link>
          </div>
        </div>
      </aside>

      <div className="relative min-h-0 flex-1">
        <RoiScanMap
          drawMode={panelTab === "search" && zoneMode === "draw" && step === 0}
          pickCenterMode={panelTab === "search" && zoneMode === "search" && step === 0}
          onCircleDraw={onCircleDrawn}
          onPolygonChange={(poly) => {
            if (!poly) {
              setCenter(null);
              setPolygon(null);
              setPlaceLabel(null);
            }
          }}
          onMapCenterPick={(lng, lat) => {
            setSelectedPinId(null);
            applyScanCenter(lng, lat);
            setFlyTo({ center: [lng, lat], zoom: 14 });
          }}
          polygon={polygon}
          zoneVisual="radius"
          centerMarker={center}
          initialView={SPAIN_VIEW}
          autoFitPolygon={Boolean(polygon && step <= 3)}
          polygonFitKey={step <= 3 ? polygonFitKey : null}
          pins={pins}
          selectedId={selectedPinId}
          onSelectPin={(id) => {
            setSelectedPinId(id);
            const pin = pins.find((x) => x.id === id);
            if (!pin) return;
            setFlyTo({ center: [pin.lng, pin.lat], zoom: 15 });
          }}
          onBboxChange={loadMap}
          flyTo={flyTo}
          maxPins={72}
          className="absolute inset-0 h-full w-full"
        />
      </div>

      {loading && <ScanRunProgress />}

      <MapListingDetailModal
        listingId={selectedPinId}
        hint={
          selectedPinId
            ? (() => {
                const p = pins.find((x) => x.id === selectedPinId);
                if (!p) return null;
                return {
                  id: p.id,
                  price: p.price,
                  roi: p.roi,
                  title: p.title,
                  city: p.city,
                  thumbnailUrl: p.thumbnailUrl,
                  bedrooms: p.bedrooms,
                  bathrooms: p.bathrooms,
                  sqm: p.sqm,
                  rentEst: p.rentEst,
                  sourcePortal: p.source,
                  sourceUrl: p.sourceUrl,
                };
              })()
            : null
        }
        onClose={() => setSelectedPinId(null)}
      />
    </div>
  );
}
