import { portalBadge } from "@/lib/portals";
import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Todas las fotos pasan por `/api/image-proxy`: muchos CDN de portales bloquean
 * hotlinking o exigen cabeceras que un <img> no envía. Con proxy + caché de 7 días
 * las miniaturas cargan siempre y se sirven desde el edge.
 */
export function proxied(url: string | null | undefined) {
  if (!url) return null;
  if (url.startsWith("/")) return url;
  if (!/^https?:\/\//i.test(url)) return null;
  return `/api/image-proxy?u=${encodeURIComponent(url)}`;
}

export type GalleryMode = "cover" | "carousel" | "mosaic";
export type ListingGalleryProps = {
  images: (string | null | undefined)[];
  alt: string;
  portalName?: string | null;
  sourcePortal?: string | null;
  className?: string;
  /** Altura del marco (clases de Tailwind). */
  heightClass?: string;
  onOpen?: () => void;
  showThumbDots?: boolean;
  /** Carga la portada sin `lazy` (para la primera fila del feed). */
  priority?: boolean;
  fallbackName?: string | null;
};

/**
 * Galería Brasa del inmueble. Tres modos:
 *  - cover: imagen principal con navegación y contador
 *  - carousel: franja desplazable bajo la imagen
 *  - mosaic: mosaico compacto para listas
 */
export function ListingGallery({
  images,
  alt,
  portalName,
  sourcePortal,
  className = "",
  heightClass = "h-44",
  onOpen,
  showThumbDots = true,
  priority = false,
  fallbackName = null,
}: ListingGalleryProps) {
  const urls = useMemo(
    () => Array.from(new Set(images.map(proxied).filter((u): u is string => Boolean(u)))),
    [images]
  );
  const signature = urls.join("|");
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFailed({});
    setLoaded(false);
  }, [signature]);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (urls.length < 2) return;
      setLoaded(false);
      setIndex((i) => (i + dir + urls.length) % urls.length);
    },
    [urls.length]
  );

  const current = urls[index];
  const portal = portalBadge(sourcePortal ?? null);
  const label = fallbackName ?? portalName ?? portal.name;
  const initials = (label ?? "Inmueble")
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div
      // `heightClass` puede ser `absolute inset-0` (tarjetas del feed): en ese caso la
      // raíz DEBE ser el elemento posicionado. `relative` lo sobreescribía y la galería
      // colapsaba a altura 0 — 200 fotos cargadas e invisibles.
      className={`${heightClass === "absolute inset-0" ? "" : "relative"} overflow-hidden bg-raised ${heightClass} ${className}`}
    >
      <div className="absolute inset-0">
        {current && !failed[current] ? (
          <>
            {!loaded && (
              <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-deep to-raised" />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={current}
              src={current}
              alt={alt}
              referrerPolicy="no-referrer"
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
              onLoad={() => setLoaded(true)}
              onError={() => setFailed((f) => ({ ...f, [current]: true }))}
              onClick={onOpen}
              className={`h-full w-full object-cover transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              } ${onOpen ? "cursor-zoom-in" : ""}`}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-deep via-deep to-void text-ink-muted">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-line/80 text-[11px] font-black tracking-wider text-ink-muted/80">
              {initials || "RI"}
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em]">{label}</span>
            {current && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFailed((f) => ({ ...f, [current]: false }));
                }}
                className="mt-1 rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-ink-muted transition hover:border-lime/50 hover:text-lime"
              >
                Reintentar
              </button>
            )}
          </div>
        )}
      </div>

      {urls.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Imagen anterior"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            className="absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-void/70 text-ink opacity-0 backdrop-blur transition hover:bg-void group-hover/card:opacity-100 focus:opacity-100"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Imagen siguiente"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-void/70 text-ink opacity-0 backdrop-blur transition hover:bg-void group-hover/card:opacity-100 focus:opacity-100"
          >
            ›
          </button>
        </>
      )}

      {urls.length > 0 && (
        <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-void/75 px-2 py-0.5 text-[10px] font-bold tabular-nums text-ink backdrop-blur">
          {index + 1}/{urls.length}
        </span>
      )}

      {showThumbDots && urls.length > 1 && (
        <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1">
          {urls.slice(0, 6).map((u, i) => (
            <button
              key={u}
              type="button"
              aria-label={`Ver imagen ${i + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                setLoaded(false);
                setIndex(i);
              }}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-4 bg-lime-bright" : "w-1.5 bg-ink/45 hover:bg-ink/70"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Franja de miniaturas clicable bajo la imagen principal. */
export function ListingGalleryStrip({
  images,
  onSelect,
  activeIndex = 0,
  alt = "",
}: {
  images: (string | null | undefined)[];
  onSelect?: (i: number) => void;
  activeIndex?: number;
  alt?: string;
}) {
  const urls = images.map(proxied).filter((u): u is string => Boolean(u));
  if (urls.length < 2) return null;
  return (
    <div className="flex gap-1.5 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
      {urls.map((u, i) => (
        <button
          key={u}
          type="button"
          onClick={() => onSelect?.(i)}
          className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
            i === activeIndex ? "border-lime" : "border-transparent opacity-70 hover:opacity-100"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt={alt} className="h-full w-full object-cover" loading="lazy" decoding="async" />
        </button>
      ))}
    </div>
  );
}
