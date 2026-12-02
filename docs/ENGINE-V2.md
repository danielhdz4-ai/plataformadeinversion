# ENGINE v2 — motor único de datos (Radar Inversión)

> Relacionado con **PROMPT 13**. Coste cero; activación con `ENGINE_V2=1` en sombra hasta F5.

## Estado por fase

| Fase | Entrega | Flag | Estado |
|------|---------|------|--------|
| F0 | Parches día 1 (prompt-12) | — | Fuera de este doc |
| **F1** | Paquete `@pi/engine`, tabla `listing_analysis`, job sombra | `ENGINE_V2=1` | PR #41 (CI verde) |
| **F2** | Valoración comps + elasticidad + backtest distribución | sombra | En curso (`cursor/engine-v2-f2-d52e`) |
| F3 | Renta sin cap 0,0065 + reforma con fuente | sombra | Pendiente |
| F4 | Score v2 calibrado + flags + ranking sombra | sombra | En curso |
| F5 | API/UI + sync a `listings` | `ENGINE_V2_ACTIVE` | En prod (activar env Vercel) |
| F6 | `catalog_health` + alerta Resend | — | Activo |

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

## Espejos a eliminar (F5)

- `scripts/scrapers/lib/rent-cap.mjs` ↔ `apps/web/lib/listing/rent-est.ts`
- `scripts/jobs/lib/opportunity-score.mjs` ↔ `apps/web/lib/listing/opportunity-metrics.ts`

## Golden fixtures

Tests: `packages/engine/src/golden-audit.test.ts` (ids auditoría 2-dic-2026).