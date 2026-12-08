"use client";

import type { Entitlements } from "@/lib/platform/entitlements";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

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

const EntitlementsContext = createContext<EntitlementsState>(FALLBACK);

let inflight: Promise<Omit<EntitlementsState, "loading"> | null> | null = null;

async function fetchEntitlementsOnce(): Promise<Omit<EntitlementsState, "loading"> | null> {
  if (!inflight) {
    inflight = (async () => {
      try {
        const res = await fetch("/api/me/entitlements", { cache: "no-store" });
        if (!res.ok) return null;
        return (await res.json()) as Omit<EntitlementsState, "loading">;
      } catch {
        return null;
      } finally {
        inflight = null;
      }
    })();
  }
  return inflight;
}

export function EntitlementsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EntitlementsState>(FALLBACK);
  const loaded = useRef(false);

  const refresh = useCallback(async () => {
    const data = await fetchEntitlementsOnce();
    if (data) setState({ ...data, loading: false });
    else setState((s) => ({ ...s, loading: false }));
  }, []);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    void refresh();
  }, [refresh]);

  const value = useMemo(() => state, [state]);

  return <EntitlementsContext.Provider value={value}>{children}</EntitlementsContext.Provider>;
}

/** Permisos del usuario (una petición compartida por sesión). */
export function useEntitlements(): EntitlementsState {
  return useContext(EntitlementsContext);
}