import { z } from "zod";

export const listingAiAnalysisSchema = z.object({
  globalScore: z.number().min(0).max(100),
  headline: z.string(),
  summary: z.string(),
  strengths: z.array(z.string()),
  risks: z.array(z.string()),
  revaluation: z.object({
    horizonYears: z.number().int().positive(),
    annualPctEstimate: z.number(),
    rationale: z.string(),
  }),
  renovation: z.object({
    estimateEurLow: z.number().nonnegative(),
    estimateEurHigh: z.number().nonnegative(),
    scope: z.string(),
    workItems: z.array(z.string()).optional(),
  }),
  strategy: z.enum(["buy_to_let", "airbnb", "flip", "hold", "pass"]),
  strategyNote: z.string(),
  scoreBreakdown: z
    .object({
      priceVsMarket: z.number().min(0).max(100),
      location: z.number().min(0).max(100),
      growth: z.number().min(0).max(100),
      profitability: z.number().min(0).max(100),
      dataQuality: z.number().min(0).max(100),
    })
    .optional(),
});

export type ListingAiAnalysis = z.infer<typeof listingAiAnalysisSchema>;

export type ListingAiAnalysisResponse = {
  analysis: ListingAiAnalysis | null;
  cached?: boolean;
  model?: string;
  generatedAt?: string;
  premiumRequired?: boolean;
  error?: string;
};