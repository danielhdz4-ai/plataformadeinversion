"use client";

import { circleAreaKm2 } from "@/lib/map/circle-polygon";
import Link from "next/link";
import { useEffect, useState } from "react";

type ScanRow = {
  id: string;
  status: string;
  operation: string;
  createdAt: string;
  resultsCount: number;
  radiusKm?: number | null;
  placeLabel?: string | null;
};

function formatWhen(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function ScanHistoryPanel() {
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/scans")
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { items?: ScanRow[] } | null) => {
        if (!cancelled) setRows(body?.items ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-ink">Lo que has buscado</p>
      {loading && <p className="text-xs text-ink-muted">Cargando historial…</p>}
      {!loading && rows.length === 0 && (
        <p className="rounded-lg border border-dashed border-line px-3 py-4 text-xs text-ink-muted">
          Aún no hay scans. Lanza tu primer radar en la pestaña Búsqueda.
        </p>
      )}
      <ul className="space-y-2">
        {rows.map((row) => {
          const area =
            row.radiusKm != null ? `~${circleAreaKm2(row.radiusKm).toFixed(1)} km²` : "zona personalizada";
          return (
            <li key={row.id}>
              <Link
                href={row.status === "completed" ? `/app/scan/${row.id}` : `/app/scan/nuevo`}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-deep px-3 py-3 transition hover:border-lime/40"
              >
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">{formatWhen(row.createdAt)}</p>
                  <p className="truncate text-sm font-semibold text-ink">
                    {row.placeLabel ?? "Área en mapa"} · {area}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {row.resultsCount} oportunidades · {row.operation.replaceAll("_", " ")}
                  </p>
                </div>
                <span className="shrink-0 text-lg text-ink-muted">›</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}