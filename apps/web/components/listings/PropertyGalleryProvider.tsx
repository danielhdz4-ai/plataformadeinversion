"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type GalleryState = {
  open: (ids: string[], startId: string) => void;
};

const GalleryContext = createContext<GalleryState | null>(null);

function proxied(url: string | null | undefined) {
  if (!url) return null;
  if (url.startsWith("/")) return url;
  if (url.includes("pisos.com") || url.includes("kelify.com")) {
    return `/api/image-proxy?u=${encodeURIComponent(url)}`;
  }
  return url;
}

/**
 * Visor de fotos global. Permite a cualquier tarjeta pedir
 * "abre estas fotos" sin duplicar modales por componente.
 */
export function PropertyGalleryProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<"one" | "grid">("one");
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState<string>("");
  const cache = useRef(new Map<string, string[]>());

  const visible = ids.length > 0;
  const currentId = visible ? ids[active] : null;

  const open = useCallback((nextIds: string[], startId: string) => {
    const idx = Math.max(0, nextIds.indexOf(startId));
    setIds(nextIds);
    setActive(idx);
    setMode("one");
  }, []);

  useEffect(() => {
    if (!currentId) return;
    const hit = cache.current.get(currentId);
    if (hit) {
      setImages(hit);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setImages([]);
    (async () => {
      try {
        const r = await fetch(`/api/listings/${currentId}`);
        if (!r.ok) return;
        const data = (await r.json()) as {
          title?: string;
          thumbnail_url?: string | null;
          images?: string[] | null;
        };
        if (cancelled) return;
        const list = [data.thumbnail_url, ...(Array.isArray(data.images) ? data.images : [])]
          .map(proxied)
          .filter((u): u is string => Boolean(u));
        const unique = Array.from(new Set(list));
        cache.current.set(currentId, unique);
        setImages(unique);
        if (data.title) setTitle(data.title);
      } catch {
        /* sin fotos */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentId]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIds([]);
      if (mode !== "one" || ids.length < 2) return;
      if (e.key === "ArrowRight") setActive((i) => (i + 1) % ids.length);
      if (e.key === "ArrowLeft") setActive((i) => (i - 1 + ids.length) % ids.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, mode, ids.length]);

  const api = useMemo<GalleryState>(() => ({ open }), [open]);

  return (
    <GalleryContext.Provider value={api}>
      {children}
      {visible && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-void/96 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{title || "Fotos del inmueble"}</p>
              <p className="text-[11px] tabular-nums text-ink-muted">
                Inmueble {active + 1} de {ids.length}
                {images.length > 0 ? ` · ${images.length} fotos` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full border border-line bg-surface p-0.5 text-[11px]">
                {(
                  [
                    ["one", "Ficha"],
                    ["grid", "Mosaico"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`rounded-full px-3 py-1 font-semibold transition ${
                      mode === m ? "bg-lime-bright text-lime-ink" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIds([])}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-clay/50 hover:text-clay"
              >
                Cerrar ✕
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center p-4">
            {ids.length > 1 && (
              <button
                type="button"
                aria-label="Inmueble anterior"
                onClick={() => setActive((i) => (i - 1 + ids.length) % ids.length)}
                className="absolute left-3 z-10 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface/90 text-xl text-ink transition hover:border-lime/60 hover:text-lime"
              >
                ‹
              </button>
            )}

            {loading ? (
              <div className="shimmer h-2/3 w-2/3 rounded-2xl bg-surface" />
            ) : images.length === 0 ? (
              <div className="text-center">
                <p className="text-sm font-semibold text-ink">Este anuncio no trae fotos</p>
                <p className="mt-1 text-xs text-ink-muted">Abre la ficha para ver el anuncio original.</p>
              </div>
            ) : mode === "grid" ? (
              <div className="grid max-h-full w-full max-w-5xl grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                {images.map((u, i) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      setMode("one");
                      setImages((prev) => [u, ...prev.filter((x) => x !== u)]);
                    }}
                    className="aspect-[4/3] overflow-hidden rounded-xl border border-line bg-deep"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={u}
                      alt={`Foto ${i + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[0]}
                alt={title || "Foto del inmueble"}
                className="max-h-full max-w-full rounded-2xl object-contain"
              />
            )}

            {ids.length > 1 && (
              <button
                type="button"
                aria-label="Inmueble siguiente"
                onClick={() => setActive((i) => (i + 1) % ids.length)}
                className="absolute right-3 z-10 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface/90 text-xl text-ink transition hover:border-lime/60 hover:text-lime"
              >
                ›
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-line px-4 py-3 [scrollbar-width:none]">
              {images.map((u, k) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setMode("one")}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                    k === 0 ? "border-lime" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </GalleryContext.Provider>
  );
}

export function usePropertyGallery() {
  return useContext(GalleryContext);
}
