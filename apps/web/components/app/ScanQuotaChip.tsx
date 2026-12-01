"use client";

import Link from "next/link";
import { useEntitlements } from "@/lib/ui/use-entitlements";

/** Indicador compacto de scans restantes (plan Gratis / Starter). */
export function ScanQuotaChip() {
  const ent = useEntitlements();
  if (ent.loading || !ent.loggedIn || ent.isPaid) return null;
  const limit = ent.scansLimit;
  if (limit == null) return null;
  const used = ent.scansUsed ?? 0;
  const left = ent.scansRemaining ?? Math.max(0, limit - used);
  return (
    <Link
      href="/app/scan/nuevo"
      className="hidden rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition hover:border-lime/50 sm:inline-block"
      title="Scans incluidos en tu plan este mes"
    >
      Scan gratis:{" "}
      <span className={left === 0 ? "text-red-400" : "text-lime"}>
        {left} de {limit} este mes
      </span>
    </Link>
  );
}