"use client";

import dynamic from "next/dynamic";

export const ExploreMap = dynamic(
  () => import("./ExploreMap").then((m) => m.ExploreMap),
  {
    ssr: false,
    loading: () => (
      <div role="status" className="flex h-[min(520px,65vh)] w-full rounded-md border border-line flex-col items-center justify-center gap-3 bg-deep text-ink-muted">
        <span className="relative grid h-10 w-10 place-items-center rounded-full border border-lime/60" aria-hidden>
          <span
            className="ri-sweep absolute inset-0 rounded-full"
            style={{ background: "conic-gradient(from 0deg, transparent 0 70%, rgba(224,252,185,0.55) 100%)" }}
          />
          <span className="relative h-1.5 w-1.5 rounded-full bg-lime" />
        </span>
        <span className="text-xs tracking-wide">Cargando mapa…</span>
      </div>
    ),
  }
);
