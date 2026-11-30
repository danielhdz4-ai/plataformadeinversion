"use client";

import { AccountMenu } from "@/components/app/AccountMenu";
import { AppSidebar } from "@/components/app/AppSidebar";
import { ScanQuotaChip } from "@/components/app/ScanQuotaChip";
import { PreviewModeBanner } from "@/components/platform/PaywallCard";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { isFullscreenRequested, useAppFullscreen } from "@/lib/ui/use-app-fullscreen";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const scanMode = pathname.startsWith("/app/scan");
  const ent = useEntitlements();

  useEffect(() => {
    document.documentElement.classList.add("app-boutique");
    return () => document.documentElement.classList.remove("app-boutique");
  }, []);
  const { fullscreen, toggle } = useAppFullscreen(isFullscreenRequested(searchParams?.toString() ?? null));

  return (
    <div className="app-shell app-boutique flex h-screen overflow-hidden bg-void text-ink">
      <AppSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="app-header-bar flex shrink-0 items-center justify-between gap-4 border-b border-line bg-void px-4 py-2.5 text-ink md:px-6">
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            <span className="eyebrow">Radar</span>
            <span className="text-line">/</span>
            <span className="text-lime">
              {scanMode
                ? "Scan"
                : pathname.startsWith("/app/oportunidades")
                  ? "Oportunidades"
                  : pathname.startsWith("/app/explorar")
                    ? "Explorar"
                    : pathname.startsWith("/app/guardados")
                      ? "Guardados"
                      : pathname.startsWith("/app/calculator")
                        ? "Calculadora"
                        : pathname.startsWith("/app/listings")
                          ? "Ficha del inmueble"
                          : pathname.startsWith("/app/premium")
                            ? "Planes"
                            : pathname.startsWith("/app/ajustes") || pathname.startsWith("/app/configuracion")
                              ? "Ajustes"
                              : "Inicio"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <ScanQuotaChip />
            <button
              type="button"
              onClick={toggle}
              title={fullscreen ? "Salir de pantalla completa (F)" : "Pantalla completa (F)"}
              aria-pressed={fullscreen}
              className="btn btn-ghost px-2.5 py-1.5 text-xs"
            >
              <span aria-hidden>{fullscreen ? "⤡" : "⤢"}</span>
              {fullscreen ? "Contraer" : "Pantalla completa"}
            </button>
            <AccountMenu />
          </div>
        </header>
        {!ent.loading && ent.previewMode && <PreviewModeBanner />}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
