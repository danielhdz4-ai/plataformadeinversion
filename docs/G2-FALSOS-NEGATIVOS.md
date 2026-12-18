# G2 — Auditoría de falsos negativos (2026-12-17)

Base: **6.451** listables activos que pasan filtros duros (precio 25–600 k€, m² ≥ 30,
thumbnail real, renta ≥ 150 €/mes, scrapeado ≤ 120 días, residencial, portal válido).
Criterio G2 actual (`scripts/ops/listable-reject-funnel.mjs`):

```
discount_verified = true
AND engine_version = 'v2-shadow-0.4.2'
AND data_confidence IN ('A','B')
AND needs_review = false
```

Resultado: **594 pasan G2**, **5.857 se descartan**.

## Desglose de los 5.857 descartados

| Bucket | nº | señal fuerte* | ≥3 comps |
|---|---:|---:|---:|
| `0_sin_analysis` — sin fila `listing_analysis` del motor v2-shadow-0.4.2 | ~~4.537~~ **0** en listables (backfill 2026-12-18) | — | — |
| `1_novfy_needsreview` — `discount_verified=false` + `needs_review=true` | 377 | 104 | 104 |
| `2_novfy_ok` — `discount_verified=false`, sin review | 626 | 6 | 6 |
| `3_vfy_lowconf` — `discount_verified=true` pero confianza C | 317 | 225 | 225 |
| `4_vfy_ab_needsreview` | 0 | — | — |

\* Señal fuerte = `score_for_ranking ≥ 60` **y** `discount_conservative_pct > 0`.

## Conclusión

- **4.537 (77,5 %) no son falsos negativos del criterio**: simplemente **no tienen
  análisis del motor actual** (son un backfill pendiente del motor v2-shadow-0.4.2).
  2.235 de ellos ya arrastran score ≥ 60 y descuento > 0 del cálculo anterior, así que
  al ejecutar el backfill podrían incorporarse al escaparate.
- De los **1.320 rechazados con análisis**, solo **335 (25,4 %)** tienen señal fuerte
  con ≥ 3 comparables y son **falsos negativos plausibles**:
  - **225** con `discount_verified=true` pero `data_confidence='C'` (rechazados solo por
    la confianza; promedio score ~71, descuento ~20-30 %).
  - **104** con `discount_verified=false` **y** `needs_review=true`, pero score ≥ 60 y
    descuento > 0 (media 32,4 %, 110 comparables de media).
  - **6** casos sueltos sin review.
- Los **985 restantes** (626 `novfy_ok` + 359 débiles) no son falsos negativos: el motor
  no encontró descuento verificable.

## Propuesta de relajación (a validar con datos antes de abrir)

1. Aceptar `data_confidence='C'` cuando `valuation_n_comps >= 3` **y**
   `discount_conservative_pct >= 15` → recupera hasta **225**.
2. Revisar qué dispara `needs_review` en los **104** con score alto (no hay flag salvo
   11 con `sqm_mismatch`; 73 son confianza C) → recupera hasta **104** más.
3. **Backfill** motor v2 sobre listables sin `listing_analysis` (prioridad escaparate):

```bash
pnpm --filter @pi/roi-engine build && pnpm --filter @pi/engine build
ENGINE_V2=1 node --env-file=.env.local scripts/jobs/backfill-engine-v2-listables.mjs --limit=500
```

CI: workflow **ENGINE v2 backfill listables** (2×/día + manual). Tras cada pasada: sync a
`listings` + `refresh_feed_showcase`.

Reproducir auditoría G2: `node --env-file=.env.local scripts/ops/g2-false-negatives.mjs`
(cuenta SQL: `SUPABASE_ACCESS_TOKEN` válido).
