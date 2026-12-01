"use client";

import { useState } from "react";
import type { PlanId } from "@/lib/plans";

export function StripeCheckoutButton({
  planId,
  label,
  className = "mt-5 block w-full rounded-lg bg-lime py-2.5 text-center text-sm font-semibold text-lime-ink disabled:opacity-50",
}: {
  planId: PlanId;
  label: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: planId }),
    });
    const body = (await res.json()) as { url?: string; error?: string };
    setBusy(false);
    if (!res.ok || !body.url) {
      setError(body.error ?? "No se pudo abrir el pago");
      return;
    }
    window.location.href = body.url;
  }

  return (
    <div>
      <button type="button" disabled={busy} onClick={() => void startCheckout()} className={className}>
        {busy ? "Redirigiendo…" : label}
      </button>
      {error && (
        <p className="mt-2 text-center text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}