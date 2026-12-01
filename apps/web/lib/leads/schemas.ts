import { z } from "zod";

const assetTypes = z.enum([
  "solares",
  "locales-comerciales",
  "naves-industriales",
  "pisos-a-reformar",
  "pisos-con-inquilinos",
  "edificios",
]);

export const ownerLeadBody = z.object({
  assetType: assetTypes,
  municipality: z.string().min(2).max(120),
  postalCode: z.string().max(12).optional(),
  neighborhood: z.string().max(120).optional(),
  surfaceM2: z.number().positive().max(1_000_000).optional(),
  condition: z.string().max(500).optional(),
  occupancy: z.string().min(1).max(64),
  expectedPrice: z.number().positive().optional(),
  urgency: z.string().max(32).optional(),
  name: z.string().min(2).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(32).optional(),
  description: z.string().max(4000).optional(),
  cadastralRef: z.string().max(64).optional(),
  consentPrivacy: z.literal(true),
  consentTeaser: z.boolean().optional(),
  sourcePage: z.string().max(256).optional(),
  utm: z.record(z.string()).optional(),
  website: z.string().max(200).optional(),
});

export const investorLeadBody = z.object({
  assetTypes: z.array(assetTypes).min(1).max(6),
  zone: z.string().min(2).max(200),
  ticketMin: z.number().nonnegative().optional(),
  ticketMax: z.number().positive().optional(),
  yieldTarget: z.string().max(120).optional(),
  profileType: z.enum(["particular", "empresa"]).optional(),
  name: z.string().min(2).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(32).optional(),
  consentPrivacy: z.literal(true),
  sourcePage: z.string().max(256).optional(),
  website: z.string().max(200).optional(),
});