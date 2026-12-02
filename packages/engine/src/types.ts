export const ENGINE_VERSION = "v2-shadow-0.4.0" as const;

export type DataConfidence = "A" | "B" | "C";

export type ValuationMethod =
  | "sale_comps"
  | "notary"
  | "cp_m2"
  | "mivau"
  | "insufficient";

export type RentBasis = "comps" | "serpavi" | "cp" | "city" | "heuristic" | "none";

export type RenoBasis = "listing_text" | "catastro_age" | "default" | "none";

export type ValuationResult = {
  valuationLow: number | null;
  valuationMid: number | null;
  valuationHigh: number | null;
  valuationMethod: ValuationMethod;
  valuationNComps: number;
  valuationDispersion: number | null;
  valuationConfidence: DataConfidence;
  discountMidPct: number | null;
  discountConservativePct: number | null;
  discountVerified: boolean;
  reason: string | null;
};

export type RentEstimate = {
  rentLow: number | null;
  rentMid: number | null;
  rentHigh: number | null;
  rentBasis: RentBasis;
  rentNComps: number;
  rentConfidence: DataConfidence;
  yieldImplausible: boolean;
  reason: string | null;
};

export type RenovationEstimate = {
  renoScope: string | null;
  renoLow: number | null;
  renoMid: number | null;
  renoHigh: number | null;
  renoBasis: RenoBasis;
  renoConfidence: DataConfidence;
  reason: string | null;
};

export type DealNumbersV2 = {
  totalCost: number;
  itpPct: number;
  itpAmount: number;
  closingCosts: number;
  roiGrossPct: number | null;
  roiGrossLow: number | null;
  roiGrossHigh: number | null;
  roiNetPct: number | null;
  roiNetLow: number | null;
  roiNetHigh: number | null;
  cashOnCashPct: number | null;
  expenseRatio: number;
};

export type ScoreBreakdownPart = {
  id: string;
  label: string;
  weight: number;
  raw: number;
  contribution: number;
};

export type ScoreResult = {
  score: number;
  scoreAdjusted: number;
  /** Nota para ordenar listados (F4, menos apelmazamiento). */
  scoreForRanking: number;
  dataConfidence: DataConfidence;
  breakdown: ScoreBreakdownPart[];
  topReasons: string[];
  flags: string[];
  needsReview: boolean;
  engineVersion: typeof ENGINE_VERSION;
};

export type ListingInput = {
  id: string;
  price: number;
  sqmListing: number | null;
  sqmCatastro: number | null;
  postalCode: string | null;
  ccaa: string | null;
  city: string | null;
  propertyKind: string | null;
  title: string | null;
  description?: string | null;
  yearBuilt: number | null;
  scrapedAt: string | null;
};

export type AnalysisContext = {
  /** Mapa CCAA → ITP % desde tax_rules (ya resuelto). */
  itpPct: number;
  /** Comparables de venta en radio (precio, sqm, kind, distance_m). */
  saleComps?: { id?: string; price: number; sqm: number | null; propertyKind: string | null }[];
  /** Comparables de alquiler. */
  rentComps?: { price: number; sqm: number | null }[];
  notary?: {
    priceM2: number | null;
    avgPrice: number | null;
    avgSurface: number | null;
    operationsCount: number | null;
    esEstimado?: boolean;
  } | null;
  serpaviRentM2?: number | null;
  /** €/m² mes desde `rent_stats_by_postal`. */
  cpRentM2?: number | null;
  cpSaleM2?: number | null;
  /** Días desde scraped_at (frescura). */
  listingAgeDays?: number | null;
};

export type ListingAnalysis = {
  engineVersion: typeof ENGINE_VERSION;
  inputsHash: string;
  valuation: ValuationResult;
  rent: RentEstimate;
  renovation: RenovationEstimate;
  deal: DealNumbersV2;
  score: ScoreResult;
  sqmResolved: number | null;
  sqmSource: "listing" | "catastro" | null;
  sqmMismatchPct: number | null;
};