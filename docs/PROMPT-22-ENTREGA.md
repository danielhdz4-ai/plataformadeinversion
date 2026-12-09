# Prompt 22 — seguimiento de entrega

> No marcar ✅ sin JSON + captura de **producción** tras deploy.

## Parte 1 — estado código local (9 dic 2026)

| ID | Tema | Código | Prod verificado |
|----|------|--------|-----------------|
| 1.1 | ROI/renta única `getListingPublicView` | En curso: build-summary sin SERPAVI en ROI; tarjeta/modal feed-first; Playwright score+desc+ROI+renta | Pendiente deploy |
| 1.2 | Verificados + ranking + diversidad 40 % portal | boost analysis, compareFeedRank, listable G2, sync job, funnel scripts | Pendiente deploy + sync job |
| 1.3 | Mapa/scan/count/stats | bbox cap 200, stale cache, health `fresh_days` | Pendiente prod |
| 1.4 | Ficha sin guiones vacíos | demografía condicional, gráfico oculto sin serie | Parcial |
| 1.5 | Planes honestos | `plans-implemented` + test + doc + premium filter | Pendiente /precios marketing |
| 1.6 | Kelify/dedup/tier1 | Pendiente | — |
| 1.7 | Stripe E2E + ITP | Post beta gratuita | — |
| 1.8 | launch-gate Playwright 9 rutas | Ampliar `probe-parity-visible-50`; gate multi-ruta pendiente | — |

## Comandos post-deploy (evidencia)

```bash
node --env-file=apps/web/.env.local scripts/ops/probe-parity-visible-50.mjs
node --env-file=apps/web/.env.local scripts/ops/listable-reject-funnel.mjs
node --env-file=apps/web/.env.local scripts/jobs/sync-engine-v2-to-listings.mjs
curl -s "https://radarinversion.com/api/health?lite=1"
```

## Parte 2

Tras beta abierta y gate 1.8 verde 3 días.