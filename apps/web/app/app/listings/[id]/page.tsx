"use client";

import { ListingDetailFullView } from "@/components/listings/ListingDetailFullView";
import { useListingDetail } from "@/lib/listing/use-listing-detail";
import {
  defaultReturnPath,
  returnNavLabel,
  sanitizeReturnPath,
} from "@/lib/listing/return-navigation";
import { markOnboardingStep } from "@/lib/platform/mark-onboarding-step";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function ListingDetailPageContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const ent = useEntitlements();

  useEffect(() => {
    if (!ent.loading && ent.loggedIn && ent.previewMode) markOnboardingStep("listing");
  }, [ent.loading, ent.loggedIn, ent.previewMode]);
  const backHref = sanitizeReturnPath(searchParams.get("from")) ?? defaultReturnPath();
  const backLabel = returnNavLabel(backHref);
  const {
    data,
    loadError,
    summary,
    summaryLoading,
    summaryEnriching,
    enriching,
    enrichError,
    enrichCatastro,
    contentLocked,
  } = useListingDetail(id);

  if (loadError) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-deep p-8">
        <div className="max-w-md space-y-4 rounded-xl border border-line bg-surface p-8 shadow-sm">
          <p className="text-ink">{loadError}</p>
          <Link href={backHref} className="text-sm font-medium text-ink underline">
            ← {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-deep p-8 text-ink-muted">
        Cargando ficha…
      </div>
    );
  }

  return (
    <ListingDetailFullView
      listing={{ ...data, id }}
      summary={summary}
      summaryLoading={summaryLoading}
      summaryEnriching={summaryEnriching}
      backHref={backHref}
      backLabel={backLabel}
      onEnrichCatastro={() => void enrichCatastro()}
      enriching={enriching}
      enrichError={enrichError}
      contentLocked={contentLocked}
    />
  );
}

export default function ListingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center bg-deep p-8 text-sm text-ink-muted">
          Cargando ficha…
        </div>
      }
    >
      <ListingDetailPageContent />
    </Suspense>
  );
}
