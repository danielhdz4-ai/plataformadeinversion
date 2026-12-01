import Stripe from "stripe";
import { type PlanId, isPlanId } from "@/lib/plans";

let client: Stripe | null = null;

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY no configurada");
  }
  if (!client) {
    client = new Stripe(key, {
      apiVersion: "2025-02-24.acacia",
      typescript: true,
    });
  }
  return client;
}

export function siteBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.VERCEL_URL?.trim()?.replace(/^/, "https://") ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export function planIdFromStripeMetadata(meta: Stripe.Metadata | null | undefined): PlanId | null {
  const raw = meta?.plan_id ?? meta?.plan;
  if (!raw || typeof raw !== "string") return null;
  return isPlanId(raw) ? raw : null;
}