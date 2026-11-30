import { AppShell } from "@/components/app/AppShell";
import { SavedListingsProvider } from "@/components/listings/SavedListingsProvider";
import { PaywallModalProvider } from "@/components/platform/PaywallModalProvider";
import { Suspense } from "react";
import "./immersive.css";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SavedListingsProvider>
      <PaywallModalProvider>
        <div className="h-screen min-h-0 overflow-hidden">
          <Suspense fallback={null}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </div>
      </PaywallModalProvider>
    </SavedListingsProvider>
  );
}
