import type { ListingCensusSection } from "@/lib/listing/census-types";
import type { InvestmentPerspective } from "@/lib/listing/investment-perspective";
import type { OpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import type { RoomRentComparable } from "@/lib/listing/room-rent";
import type { NotaryPortalStats } from "@/lib/notariado/types";

/** Renta oficial SERPAVI (MIVAU VDP001) a nivel municipio INE. */
export type SerpaviMunicipalRent = {
  municipalityIneCode: string;
  municipalityName: string;
  period: string;
  rentMonthlyMedianEur: number;
  rentM2Month: number;
  rentM2P25: number | null;
  rentM2P75: number | null;
  surfaceMedianM2: number;
  contractsMedian: number | null;
  /** Renta estimada del anuncio vs mediana SERPAVI (mismo m²), en %. */
  vsEstimatedRentPct?: number | null;
};

export type RentComparable = {
  id: string;
  title: string | null;
  price: number;
  sqm: number | null;
  bedrooms: number | null;
  distanceM: number;
  sourceUrl?: string | null;
  sourcePortal?: string | null;
};

export type RoomRentSummary = {
  comparables: RoomRentComparable[];
  estimatePerRoom: number | null;
  conservativePerRoom: number | null;
  totalEstimateMonthly: number | null;
  bedrooms: number;
};

export type ListingSummary = {
  listingId: string;
  postalCode: string | null;
  pricePerSqm: number | null;
  /** Superficie en los cálculos (anuncio o catastral si hay incoherencia). */
  sqm?: number | null;
  sqmSource?: "listing" | "catastro" | null;
  /** Desviación del m² del anuncio frente al catastral. */
  sqmMismatchPct?: number | null;
  /** Bajada de precio verificada frente al anuncio anterior. */
  priceDrop?: { from: number; to: number; pct: number; at: string | null } | null;
  /** Año de construcción según Catastro. */
  catastralYearBuilt?: number | null;
  roi: {
    rentEstMonthly: number | null;
    purchasePrice: number;
    purchaseTaxPct: number;
    purchaseTaxAmount: number;
    totalCashInvested: number;
    grossRoiPct: number | null;
    rentConfidence: string | null;
    comparablesCount: number;
  };
  comparables: RentComparable[];
  roomRent?: RoomRentSummary | null;
  notary: {
    priceM2: number | null;
    avgPrice: number | null;
    avgSurface: number | null;
    operationsCount: number | null;
    period: string | null;
    esEstimado: boolean;
    portal: NotaryPortalStats | null;
  } | null;
  neighborhood: {
    listingPriceM2: number | null;
    cpAvgPriceM2: number | null;
    vsCpPct: number | null;
  };
  officialMarket: { source: string; period: string; metrics: Record<string, unknown> }[];
  /** Referencia alquiler declarado (SERPAVI) en el municipio del anuncio. */
  serpavi?: SerpaviMunicipalRent | null;
  priceEvolution: {
    saleM2: { x: string; y: number }[];
    rentM2: { x: string; y: number }[];
    saleChangePct: number;
    rentChangePct: number;
    source?: "penotariado" | "estimated";
    sourceLabel?: string;
    displayable?: boolean;
  };
  demographics: ListingCensusSection | { note: string };
  localDevelopments: readonly {
    title: string;
    category: string;
    year: string;
    description: string;
  }[];
  nearbyPlaces: { note: string };
  opportunity: OpportunityMetrics;
  /** Scoring, fortalezas/debilidades y caja de inversión (siempre, también con ROI bajo). */
  investmentPerspective?: InvestmentPerspective;
};
