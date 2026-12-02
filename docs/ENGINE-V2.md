# ENGINE v2 — motor único de datos (Radar Inversión)

> Relacionado con **PROMPT 13**. Coste cero; activación con `ENGINE_V2=1` en sombra hasta F5.

## Estado por fase

| Fase | Entrega | Flag | Estado |
|------|---------|------|--------|
| F0 | Parches día 1 (prompt-12) | — | Fuera de este doc |
| **F1** | Paquete `@pi/engine`, tabla `listing_analysis`, job sombra | `ENGINE_V2=1` | Hecho |
| **F2** | Valoración comps + elasticidad + backtest | sombra | Hecho |
| **F3** | Renta sin cap 0,0065 + reforma (`reno_cost_table`) | sombra | Hecho |
| **F4** | Score v2 + flags + ranking + cohortes | sombra | Hecho |
| **F5** | API/UI + `sync-engine-v2-to-listings` | `ENGINE_V2_ACTIVE` | Hecho (PR #46) |
| **F6** | `catalog_health` + rent cap + alerta Resend | — | Hecho |

## Principios

1. Sin dato fiable → `null` + `reason`, nunca presentar heurística como verdad.
2. Procedencia (`basis`), intervalo (`low/mid/high`), confianza (`A`/`B`/`C`).
3. **Un** motor TypeScript (`packages/engine`); jobs importan `dist/` compilado.
4. UI no recalcula lo persistido (F5).
5. Descuento verificado solo vs `valuation_low`.

## Paquete `@pi/engine`

Funciones puras: `resolveSqm`, `resolveItpPct`, `valuate`, `estimateRent`, `estimateRenovation`, `computeDeal`, `scoreListing`, `analyzeListing`.

F2: comps por CP en job sombra; `scripts/jobs/engine-v2-backtest.mjs` para distribución de descuentos.

Decisiones de alcance: **`docs/ENGINEERING-DECISIONS.md`**.

## Tabla `listing_analysis`

Migración: `supabase/migrations/20251202180000_listing_analysis.sql`.

Job sombra:

```bash
pnpm --filter @pi/roi-engine build
pnpm --filter @pi/engine build
ENGINE_V2=1 node --env-file=.env.local scripts/jobs/analyze-listings-shadow.mjs
```

## Decisiones pendientes (Daniel) — ver §10 del PROMPT 13

| Tema | Recomendación técnica (coste 0) |
|------|----------------------------------|
| Fuente reforma | Empezar con rangos ITeC/BEDEC **citados** en doc + ampliación manual; CYPE si hay licencia más adelante |
| Rangos A/B/C en UI pública | Sí en ficha; en feed solo badge compacto ("dato A" / "por revisar") |
| Umbral chollo | `discount_conservative ≥ 10 %` y confianza ≥ B (como prompt) |
| Gastos ROI neto | Mantener 18 % default editable en calculadora (F5); exponer supuestos |
| Idealista + proxy | Mantener hasta revisión legal; no escalar scrape Idealista sin OK |

## Espejos legacy

Con `ENGINE_V2_ACTIVE=1`, `sync-listing-opportunities` no escribe scores viejos. Eliminación física de `.mjs` duplicados queda para limpieza posterior (sin cambio de comportamiento en prod).

## Golden fixtures

Tests: `packages/engine/src/golden-audit.test.ts` (ids auditoría 2-dic-2026).