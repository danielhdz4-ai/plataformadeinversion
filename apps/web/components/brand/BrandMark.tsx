"use client";

/**
 * Marca Radar Inversión (Brasa): anillos de radar con barrido y
 * destello de oportunidad. SVG puro, hereda tema y escala sin pérdida.
 */
export function BrandMark({
  size = 28,
  className = "",
  animated = true,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Radar Inversión"
    >
      <defs>
        <radialGradient id="ri-vignette" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--t-lime)" stopOpacity="0.22" />
          <stop offset="70%" stopColor="var(--t-lime)" stopOpacity="0.04" />
          <stop offset="100%" stopColor="var(--t-lime)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ri-sweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--t-lime)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--t-lime)" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="11" fill="var(--t-void)" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="11"
        stroke="var(--t-lime)"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <circle cx="20" cy="20" r="15.5" fill="url(#ri-vignette)" />

      {/* Rejilla polar: anillos + radiales a 30°, estilo pantalla de radar */}
      <g stroke="var(--t-lime)" fill="none">
        <circle cx="20" cy="20" r="14.5" strokeOpacity="0.4" strokeWidth="1.2" />
        <circle cx="20" cy="20" r="10.5" strokeOpacity="0.24" strokeWidth="0.9" />
        <circle cx="20" cy="20" r="6.5" strokeOpacity="0.2" strokeWidth="0.9" />
        <circle cx="20" cy="20" r="2.8" strokeOpacity="0.16" strokeWidth="0.9" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i * Math.PI) / 6;
          const x1 = 20 + Math.cos(a) * 3.2;
          const y1 = 20 + Math.sin(a) * 3.2;
          const x2 = 20 + Math.cos(a) * 14.5;
          const y2 = 20 + Math.sin(a) * 14.5;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeOpacity={i % 3 === 0 ? 0.22 : 0.1}
              strokeWidth="0.7"
            />
          );
        })}
      </g>

      {/* Barrido cónico con estela */}
      <g
        className={animated ? "ri-sweep" : undefined}
        style={{ transformOrigin: "20px 20px" }}
      >
        <path d="M20 20 L20 5.5 A14.5 14.5 0 0 1 33 12.9 Z" fill="url(#ri-sweep)" />
        <line x1="20" y1="20" x2="20" y2="5.5" stroke="var(--t-lime)" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Ecos detectados */}
      <g className={animated ? "ri-echo" : undefined}>
        <circle cx="27.2" cy="12.4" r="1.7" fill="var(--t-mint)" />
        <circle cx="12.2" cy="25.6" r="1.3" fill="var(--t-mint)" fillOpacity="0.75" />
        <circle cx="25.4" cy="26.8" r="1" fill="var(--t-lime)" fillOpacity="0.8" />
      </g>
      <g className={animated ? "ri-ping" : undefined} style={{ transformOrigin: "27.2px 12.4px" }}>
        <circle cx="27.2" cy="12.4" r="4.6" stroke="var(--t-mint)" strokeOpacity="0.5" strokeWidth="0.9" />
      </g>

      <circle cx="20" cy="20" r="1.6" fill="var(--t-lime)" />
    </svg>
  );
}

/** Logotipo completo: marca + nombre apilado (RADAR / Inversión). */
export function BrandLogo({
  className = "",
  size = 34,
  compact = false,
}: {
  className?: string;
  size?: number;
  compact?: boolean;
}) {
  return (
    <span className={`group flex min-w-0 items-center gap-3 ${className}`}>
      <span className="ri-lift grid shrink-0 place-items-center">
        <BrandMark size={size} />
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-col leading-[0.92]">
          <span className="whitespace-nowrap text-[20px] font-black uppercase leading-[0.9] tracking-[-0.035em] text-ink">
            Radar
          </span>
          <span className="whitespace-nowrap text-[20px] font-black uppercase leading-[0.92] tracking-[-0.035em] text-lime">
            Inversión
          </span>
        </span>
      )}
    </span>
  );
}
