import type { ListingSummary } from "@/lib/listing/summary-types";

/** Resumen vía API (light = sin RPC censal/comparables). */
export async function fetchListingSummary(
  ids: string[],
  opts?: { light?: boolean; mode?: "whole" | "rooms"; signal?: AbortSignal }
): Promise<Record<string, ListingSummary>> {
  if (ids.length === 0) return {};
  const res = await fetch("/api/listings/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: ids.slice(0, 60), mode: opts?.mode ?? "whole", light: opts?.light === true }),
    signal: opts?.signal,
  });
  const data = (await res.json().catch(() => ({}))) as {
    summaries?: Record<string, ListingSummary>;
  };
  if (res.ok) return data.summaries ?? {};
  if (res.status === 402 && data.summaries) return data.summaries;
  return {};
}