# P0 — checklist pre-merge (`cursor/launch-gate-p0-d52e`)

## SQL en prod

| Pieza | Estado |
|-------|--------|
| Polígono geography + GiST | Usuario: **aplicado** |
| `20251205201000` (índice chollos con precio, geo coalesce) | Sustituir índice vía manual |
| `20251205210000` (`scan_results.rent_basis`, polígono `geocode_quality is not null and < 5`) | **Pegar si falta** |
| `supabase/manual/chollos-index-concurrently.sql` | Índice sin predicado precio; **Opción C** en SQL Editor si CONCURRENTLY da 25001 |

## Madrid 2 km — buy_to_rent (tras deploy + SQL + rerun)

Medir con:

```bash
node --env-file=.env.local scripts/ops/audit-madrid-scan-geocode.mjs
```

Tras `?rerun=1` del escáner:

- **zone_total**: baja vs ~2354 (excluye `geocode_quality` null/≥5 en RPC + calidad CP centroide).
- **result_total**: inventario con ROI rankeable; renta al techo → fallback **SERPAVI** (`rent_basis=serpavi`, conf **medium**); `roi_gross` null solo sin SERPAVI municipal.
- **Vacío**: `status=completed_empty`, `completion_reason` del wizard («Ningún anuncio pasó…» o aviso de filtros ampliados si `rankingRelaxed`).

## Workflow Actions

**Launch gate — ENGINE v2 sync 0.4.2** (`workflow_dispatch`):

- Est. **20–45 min** (12 páginas shadow ≈ 25 min + sync + verify).
- Resumen: JSON de `verify-listing-opportunity` para AS-363 en el step summary.

## PR checklist G2 / G7 / G9

| Gate | Merge code | Post-merge verificado |
|------|------------|------------------------|
| **G9** | geography, CP centroide, geo null | Valencia/Sevilla/Málaga/buy; rerun Madrid top-50 sin 28033 |
| **G2** | 0.4.2 + sanitize + workflow sync | AS-363 `discountVerified=false`; feed 0.4.2 |
| **G7** | price_suspect dinámico, score≤100, índice | `/api/chollos` <3 s p95, sin 500 |
| **G4** | — | **No en este PR** (rama L2) |
| **G1** | — | **No en este PR** |
| **Perf feed** | índice chollos | oportunidades/summary <1,5 s — pendiente medición |