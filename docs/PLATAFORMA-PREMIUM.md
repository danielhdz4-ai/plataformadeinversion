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
| habitaclia | Complemento P1 | `scrape-p1-portals.yml` |
| Idealista | **No productivo** (bloqueos); excluido del ingest por defecto | — |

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