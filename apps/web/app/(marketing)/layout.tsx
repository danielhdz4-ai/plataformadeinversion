import type { ReactNode } from "react";
import { CookieBanner } from "@/components/marketing/CookieBanner";
import { MotionProvider } from "@/components/marketing/MotionProvider";
import { OpportunityModalProvider } from "@/components/marketing/OpportunityModal";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <OpportunityModalProvider>
        <SiteHeader />
        <main id="contenido" className="bg-ink-950">
          {children}
        </main>
        <SiteFooter />
        <CookieBanner />
      </OpportunityModalProvider>
    </MotionProvider>
  );
}
