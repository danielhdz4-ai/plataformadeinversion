"use client";

import { AdminConsoleLink } from "@/components/admin/AdminConsoleLink";
import { AccountMenu } from "@/components/app/AccountMenu";
import { AppSidebar } from "@/components/app/AppSidebar";
import { ScanQuotaChip } from "@/components/app/ScanQuotaChip";
import { PreviewModeBanner } from "@/components/platform/PaywallCard";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const scanMode = pathname.startsWith("/app/scan");
  const ent = useEntitlements();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.add("app-boutique");
    return () => document.documentElement.classList.remove("app-boutique");
  }, []);
  return (
    <div className="app-shell app-boutique flex h-screen overflow-hidden bg-void text-ink">
      <AppSidebar mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="app-header-bar flex shrink-0 items-center justify-between gap-4 border-b border-line bg-void px-4 py-2.5 text-ink md:px-6">
          <div className="flex min-w-0 items-center gap-2 text-[12px] font-semibold">
            <button
              type="button"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-ink-muted transition hover:bg-raised hover:text-ink md:hidden"
              aria-label="Abrir menú de navegación"
              onClick={() => setMobileNavOpen(true)}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
            <span className="eyebrow">Radar</span>
            <span className="text-line">/</span>
            <span className="text-lime">
              {scanMode
                ? "Scan"
                : pathname.startsWith("/app/chollos")
                  ? "Chollos"
                  : pathname.startsWith("/app/alertas")
                    ? "Alertas"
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
                                : pathname.startsWith("/app/ajustes") ||
                                    pathname.startsWith("/app/configuracion")
                                  ? "Ajustes"
                                  : "Inicio"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <AdminConsoleLink />
            <ScanQuotaChip />
            <AccountMenu />
          </div>
        </header>
        {!ent.loading && ent.previewMode && <PreviewModeBanner />}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
