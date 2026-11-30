"use client";

import type { Entitlements } from "@/lib/platform/entitlements";
import { useEffect, useState } from "react";

export type EntitlementsState = Entitlements & {
  email: string | null;
  isAdmin: boolean;
  complimentaryPlus?: boolean;
  planLabel: string;
  loading: boolean;
  scansUsed?: number;
  scansLimit?: number | null;
  scansRemaining?: number | null;
  onboardingSteps?: Record<string, string> | null;
  onboardingDismissedAt?: string | null;
  onboardingCompletedAt?: string | null;
};

const FALLBACK: EntitlementsState = {
  planId: "free",
  planName: "Gratis",
  planLabel: "Gratis",
  previewMode: true,
  isPaid: false,
  loggedIn: false,
  showcaseLimit: 48,
  canViewFullListing: false,
  canViewSourcePortal: false,
  canViewMarketAnalysis: false,
  canUseAiAnalysis: false,
  canExportListings: false,
  canRunFullScan: false,
  canDrawScanZone: false,
  canUseScanNearMe: false,
  email: null,
  isAdmin: false,
  loading: true,
  scansUsed: 0,
  scansLimit: 1,
  scansRemaining: 1,
};

/** Permisos del usuario en cliente (sincronizado con `/api/me/entitlements`). */
export function useEntitlements(): EntitlementsState {
  const [state, setState] = useState<EntitlementsState>(FALLBACK);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/me/entitlements", { cache: "no-store" });
        if (!res.ok) {
          if (alive) setState((s) => ({ ...s, loading: false }));
          return;
        }
        const data = (await res.json()) as Omit<EntitlementsState, "loading">;
        if (alive) setState({ ...data, loading: false });
      } catch {
        if (alive) setState((s) => ({ ...s, loading: false }));
      }
    };
    void load();
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return state;
}