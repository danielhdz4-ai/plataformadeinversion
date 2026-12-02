# Qué seguir implementando y mejorando

> Actualizado: 2026-12-02 (Europe/Madrid). Orden recomendado para el producto **Radar Inversión**.

## Vigilancia automática (hecho en repo)

| Job | Qué vigila | Cuándo reanudar trabajo |
|-----|------------|-------------------------|
| `watch-ine.yml` | Portal, wstempus, OGC secciones | **Sync INE census Tier 1**, métricas INE en `sync-official` |
| `watch-penotariado.yml` | Mapa notarial | `PENOTARIADO_FETCH=1`, job `sync-notary-tier1` |

## P0 — Datos (primero)

| Prioridad | Qué | Estado | Siguiente paso técnico |
|-----------|-----|--------|------------------------|
| 1 | **SERPAVI / MIVAU** | 🟢 en Supabase | Nada urgente; cron `sync-official-csv` |
| 2 | **Censo Tier 1** (08, 28, 46…) | 🟡 8 870 secciones (08+28) | Cuando **watch-ine** verde → workflow **Sync INE census (Tier 1)** |
| 3 | **Métricas INE por sección** (renta, empleo) | 🔴 | Tras geometría: job mensual tablas INEbase (no el visor web) |
| 4 | **Notariado CP** | 🔴 502 | Tras **watch-penotariado** verde: redescubrir API ArcGIS |
| 5 | **Registradores** CKAN | 🟡 parser + fallback | Probar desde Actions; URL puede cambiar trimestral |

## P1 — Producto que ya vende credibilidad

| Prioridad | Qué | Por qué |
|-----------|-----|---------|
| 1 | **Perspectiva inversión** en todas las fichas (scoring, caja, baja rentabilidad) | 🟢 en main; revisar copy y umbrales |
| 2 | **Chollos** — pisos baratos nacionales (alquilar / reformar) | 🟢 `/app/chollos` |
| 3 | **Explorar / scan** sin ocultar ROI bajo | 🟢; medir uso real |
| 4 | **IA Gemini** (workItems, scoreBreakdown) | 🟡; cache y límites Starter/Plus |
| 5 | **Bajadas de precio + alertas email** | 🟢; afinar plantillas Resend en prod |
| 6 | **Cuota Supabase Free** (egress/logs) | 🟡 `ZONE_LIVE_INGEST=smart` + doc `SUPABASE-CUOTA-FREE.md` |

## P2 — Inventario y calidad

| Prioridad | Qué |
|-----------|-----|
| 1 | Alquiler con **CP + m²** (más comparables por barrio) |
| 2 | **Dedup** cross-portal estable en prod (cron) |
| 3 | Más **tier1 scrapers** (Fotocasa alquiler, cobertura provincial) |
| 4 | **Altamira / Servihabitat** ya en código → medir volumen en mapa |

## P3 — UX / conversión

| Prioridad | Qué |
|-----------|-----|
| 1 | Ficha **full-bleed** (P3.1b) |
| 2 | **Onboarding** primer scan &lt; 60 s (P4.2) |
| 3 | **Heatmap ROI** por CP en mapa (P3.5) | 🟡 capa en Explorar + RPC `roi_heatmap_by_cp_in_bbox` |
| 4 | **PDF informe** marca (P3.3) |
| 5 | **SEO** landings CP/ciudad (P3.4) |
| — | **Scan express** onboarding | 🟡 `?demo=1` La Barceloneta |

## P4 — Negocio

| Prioridad | Qué |
|-----------|-----|
| 1 | **Leads /vender** + CRM admin en **prod** (smoke `pnpm ops:smoke:owner-lead`) |
| 2 | **Stripe** ↔ `subscriptions` (P4.6) tras migraciones en Supabase |
| 3 | Sync secrets **Vercel** (Resend, Gemini, cron) — reglas canónicas `danielhdz4-ai` |

## No hacer ahora (desperdicio de tokens/tiempo)

- Importar **toda España** sección a sección con el agente en chat.
- Depender del **visor web** ine.es para descargar (caído / HTTP2); usar **Actions + OGC** o shapefile anual.
- Duplicar CSV en git.

## Cuando INE vuelva (checklist 5 min)

1. Actions → **Watch INE health** → debe pasar.
2. **Sync INE census (Tier 1 provinces)**.
3. **Sync official CSV** (completo o solo `ine-vte-39364`, `ine-irav-72975`).
4. Verificar `census_sections` y `official_market_stats` en Supabase.