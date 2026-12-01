# Datos de ROI y rentabilidad

## Tabla canónica: `listing_investment`

| Campo | Significado |
|-------|-------------|
| `rent_est` | Alquiler mensual estimado (€) |
| `rent_confidence` | `high` \| `medium` \| `low` |
| `comparables_count` | Nº de comparables usados (espaciales o ref. CP) |
| `roi_gross` | `(rent_est × 12) / precio_venta × 100` |
| `computed_at` | Último cálculo |

La UI y el mapa usan `resolveDisplayGrossRoiPct` (`apps/web/lib/listing/gross-roi.ts`) para no mostrar ROI incoherente si el precio cambió tras el scrape.

## Cómo se calcula `rent_est`

Orden en `scripts/jobs/precompute-roi.mjs`:

1. **Comparables espaciales** — RPC `rent_comparables_near` (~800 m). Renta con `computeSanityRent` (misma lógica que la ficha: €/m² con m², referencia CP, provincial).
2. **Referencia CP** — Mediana €/m²/mes de alquileres en el mismo CP (`rent_stats_by_postal` / `rent_price_by_postal`).
3. **Benchmark ciudad** — Tabla `rent_benchmarks` por slug de ciudad.
4. **Heurística global** — Comparables por dormitorios/m² en todo el inventario.

Techo: `capRentEstForSalePrice` evita ROI artificial ~7,8 %.

## Referencia de alquiler por CP

- Migración `20251128160000_rent_reference_cp.sql` + caché `rent_stats_by_postal`.
- Refresco: `pnpm rent:refresh-cp` o workflow `refresh-rent-stats.yml` (diario).
- Ficha / summary API: `loadRentM2ByPostal` → `rent_reference_for_cp`.

## Jobs y comandos

| Comando | Uso |
|---------|-----|
| `pnpm precompute:roi` | Recalcula renta + ROI de ventas activas |
| `pnpm sync:roi` | Solo sincroniza `roi_gross` desde `rent_est` (RPC rápida) |
| `node scripts/jobs/roi-recalc-pipeline.mjs` | Pipeline completo (rent CP → precompute → absurdos → oportunidades) |
| `node scripts/ops/roi-platform-audit.mjs` | Informe JSON de cobertura y distribución |
| `node scripts/ops/audit-roi-stale.mjs` | ROI desincronizado respecto al precio |

## Oportunidades

`sync-listing-opportunities.mjs` marca `is_opportunity` y `opportunity_score` tras ROI, usando notariado (`notary_stats`), descuento vs valoración y ROI.

## CI

Workflow `.github/workflows/precompute-roi.yml` — 2×/día y tras scrapes relevantes.

## Código postal (impacto en ROI)

Sin `postal_code` no hay referencia de alquiler por CP ni comparables espaciales fiables.

| Herramienta | Uso |
|-------------|-----|
| `pnpm backfill:postal` | URL → vecino geom → tag centroides → Nominatim inverso |
| `transfer_postal_from_neighbors` (SQL) | Copia CP del anuncio geolocalizado más cercano |
| `.github/workflows/backfill-postal-code.yml` | Job diario |

Tras un backfill masivo conviene `pnpm rent:refresh-cp` y `pnpm precompute:roi`.

## Notariado y rentabilidad

El ROI bruto **no** usa notariado; el notariado alimenta descuento vs mercado en el score de oportunidad (`resolveValuationFromNotary` en `opportunity-score.mjs`).