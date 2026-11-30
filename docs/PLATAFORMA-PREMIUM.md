# Plataforma premium — datos reales y scrapers

Radar Inversión se vende como herramienta **profesional**: cada cifra visible debe tener respaldo (renta, notariado, CP) o no mostrarse.

## Criterios de calidad (gates)

| Gate | Regla | Código / job |
|------|--------|----------------|
| ROI en UI | No mostrar 7,8 % heurístico sin comparables | `grossRoiForDisplay` |
| Descuento | Valoración incoherente (>35 %) no infla descuento | `resolveValuation`, job oportunidades |
| Renta | `rent_confidence` high/medium/low; CP cuando no hay comps | `precompute-roi`, `rent_stats_by_postal` |
| Feed residencial | Precio y m² mínimos, sin demo | `OPPORTUNITY_FEED_DEFAULTS` |
| Scrapers | Cada run en `scrape_runs`; alerta si 3×0 inserts | `scrape-health-alert.yml` |
| Oportunidades | Flag `is_opportunity` solo tras job | `sync-listing-opportunities.mjs` |

## Portales de venta (objetivo: todos activos y frescos)

| Portal | Rol | Workflow |
|--------|-----|----------|
| Fotocasa | Masivo nacional | `scrape-p1-portals.yml`, tier1/tier2 |
| pisos.com | Venta + alquiler (ROI) | `scrape-pisos-sale/rent.yml` |
| Kelify | Descuentos banco/activo | `scrape-kelify-*.yml` |
| Hipoges / Solvia | REO | `scrape-bank-portals.yml` |
| Altamira / Servihabitat | REO | `scrape-bank-portals.yml` |
| habitaclia | Complemento P1; vivo en cron + archivo por ciudad | `scrape-p1-portals.yml` |
| Idealista | **No productivo** (bloqueos); excluido del ingest por defecto | — |

## Frescura y bajas (no mostrar vendidos/retirados)

1. **Live en cada run**: los scrapers tocan `last_seen_at` (y `scraped_at`) al ver el anuncio en el portal **en ese momento** — no es un volcado estático.
2. **Scan / ingestión por polígono** (tiempo casi real para el usuario): tras raspar la zona, `archive_stale_listings_in_polygon` pasa a `archived` las ventas en el polígono cuyo `last_seen_at` es anterior al inicio del ingest (portales: fotocasa, pisos, kelify, habitaclia).
3. **P1 habitaclia por ciudad**: al terminar cada capital, `archiveUnseenInZone` archiva habitaclia **activos** en el bbox de la ciudad que **no** salieron en ese paso (mismo patrón que distritos Fotocasa). `ARCHIVE_STALE=0` lo desactiva.
4. **UI / oportunidades**: consultas con `status = active`; feed de chollos exige `scraped_at` reciente (ventana 14 días). Los `archived` no se listan; `purge-archived-listings` borra el histórico >90 días.
5. **Batch nacional P1** (1×/día): no es streaming continuo; la «casi tiempo real» del producto es **scan + ingestión de zona** y crons Kelify/tier.

Objetivo: ampliar ciudades **aumenta cobertura viva**, no antigua, siempre que el cron P1 corra y el archivo por zona esté activo.

## Operación diaria

```bash
# Panorama único (DB + prod smoke)
pnpm ops:quality-audit

# ROI + oportunidades (local, requiere SUPABASE_SERVICE_ROLE)
pnpm roi:pipeline

# E2E páginas y APIs públicas
node scripts/ops/e2e-smoke.mjs https://radarinversion.com

# Disparar scrapers / sync en GitHub
pnpm ops:trigger:data-pipeline
```

## Objetivos numéricos (prod, nov 2026)

- Venta activa: **> 45 000**
- Cobertura `listing_investment`: **> 95 %**
- Oportunidades marcadas (`is_opportunity`): **> 2 000** en ventana 14 días
- Cada portal con **> 500** activos y refresco **< 7 días** (excepción: habitaclia en recuperación)

Auditoría viva: `node scripts/ops/platform-quality-audit.mjs`.