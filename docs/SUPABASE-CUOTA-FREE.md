# Supabase Free — por qué se rompe la cuota y qué hicimos

## Diagnóstico (dic 2025 — org `plataformadeinversion`)

| Métrica | Uso observado | Límite | Causa principal |
|---------|---------------|--------|-----------------|
| **Log ingestion** | ~8,5 GB (**849 %**) | 1 GB | Miles de peticiones REST desde **GitHub Actions** (scrapers) + **`precompute-roi` encadenado** tras cada scrape |
| **Egress** | ~10,5 GB (**211 %**) | 5 GB | Mismo tráfico + **`loadAllRentComps()`** leyendo **todo** el inventario de alquiler en cada precompute + feeds pesados |

Con **5 MAU** el problema no es el tamaño de la BD (~0,2 GB) sino la **automatización** (decenas de workflows/día y un job que recorría el catálogo entero sin límite).

### Arreglos prioritarios (rama `cursor/supabase-quota-fix-d52e`)

1. **`precompute-roi`**: lote **1200** ventas/día, sin volcado global de alquileres; **sin** `workflow_run` tras cada scraper.
2. **Health / keepalive**: ping **lite** (`limit 1` + `catalog_stats` opcional), no `COUNT(*)` ni RPC espacial en cada ping.
3. **Crons**: scrapers **1×/día** (antes 2×); Kelify España **semanal** y menos listados; catastro **2×/semana**.
4. **Vercel**: `node scripts/ops/vercel-env-supabase-quota.mjs` → `ZONE_FEED_LITE`, `HEALTH_LITE`, etc.

Si sigues por encima hasta el **corte del ciclo** (~día 17): en GitHub **desactiva** temporalmente `Kelify discover Spain`, `scrape-tier2-rotate` y `geocode-batch` (solo `workflow_dispatch`).

## Qué mide Supabase (plan Free)

| Métrica | Límite | Qué cuenta |
|---------|--------|------------|
| **Egress** | 5 GB / ciclo | Datos que salen de la BD (REST/RPC, respuestas PostgREST). |
| **Log ingestion** | 1 GB / ciclo | Logs de API, Postgres y Auth en el dashboard. |

**Muchas peticiones pequeñas** (scrapers, mapa, zonas) suman **egress + logs** aunque la BD ocupe poco (≈0,17 GB).

## Causas principales en Radar Inversión

1. **GitHub Actions — scrapers** (districts cada 4 h, banca 4×/día, Madrid 4×/día, etc.): miles de `insert`/`select` con `service_role` → logs API masivos.
2. **Feed por zona** (`/api/opportunities/zone`): antes generaba **resumen completo** (notariado, INE, MIVAU…) para **cientos** de pisos por búsqueda → picos de egress.
3. **Mapa Explorar**: hasta **7 RPC** `map_listings_in_bbox` por movimiento de mapa.
4. **Importación “live” en segundo plano** al buscar un CP (`after()` + scrape): más escrituras y lecturas.
5. **Polling en el navegador**: Oportunidades cada 90 s; Explorar con CP importando cada 10 s.
6. **Health / keepalive**: `platform-uptime-check` cada 2 h + `/api/health` con conteos.

Con **5 MAU**, el peso no es la BD sino **automación + producto muy “chatty” con Supabase**.

## Cambios en código (rama `cursor/supabase-free-tier-d52e`)

| Cambio | Efecto |
|--------|--------|
| `ZONE_FEED_LITE` (por defecto **lite**) | Zona sin `buildSummariesBatch` masivo; fichas completas bajo demanda. |
| `MAP_LISTINGS_SINGLE_RPC` (por defecto **1 RPC**) | Mapa: ×7 menos llamadas por bbox. |
| `ZONE_LIVE_INGEST=smart` (por defecto) | Importa en segundo plano solo CP **frío** (>72 h) o stock **&lt;35**; el usuario sigue viendo “importando…” cuando toca. |
| Crons Actions más lentos | districts 1×/día; banca/Madrid 1×/día; catastro 1×/día; uptime 2×/día. |
| Poll UI | Oportunidades 180 s; Explorar import 20 s. |

## Variables recomendadas en Vercel (proyecto `web`)

```
ZONE_FEED_LITE=1
MAP_LISTINGS_SINGLE_RPC=1
MAP_CP_SINGLE_RPC=1
ZONE_LIVE_INGEST=smart
LOG_CP_COLD_ZONE=0
```

`ZONE_LIVE_INGEST=always` solo si necesitas el comportamiento antiguo (más egress). El botón **Actualizar zona** / `wait=1` en Explorar **sigue forzando** scrape (mismo premium percibido).

## Mismo producto premium (qué no cambia para el cliente)

- **Scan** y crons diarios en ciudades tier‑1 siguen renovando stock (&lt;48–72 h en zonas activas).
- Ficha completa, ROI y perspectiva inversión: **al abrir el piso** (no en el feed de zona).
- CP **nuevo o frío**: importación en segundo plano igual que antes (modo `smart`).
- Explorar con **wait** o polling cada 20 s: el usuario ve anuncios entrando.

## Qué puedes hacer ya (sin pagar Pro)

1. **Actions**: desactivar temporalmente workflows que no sean críticos (`scrape-districts-continuous`, `scrape-kelify-spain`, duplicados…).
2. **Esperar** al corte del ciclo (p. ej. ~17 dic) — la cuota se reinicia; con los cambios debería aguantar mejor.
3. **Logs en dashboard**: Settings → si puedes bajar retención / verbosidad, hazlo. En SQL (una vez): migración `20251225210000_map_rpc_workers_and_log_statement.sql` pone `log_statement = 'ddl'` para que no se guarden todos los `CREATE OR REPLACE FUNCTION` / consultas en Log ingestion al pegar SQL en el editor.
4. **No lanzar** ingestas masivas manuales desde el agente cada hora.

## Qué no gastar cuota

- Importar censo España entero en bucle desde chat.
- Abrir Explorar con muchas pestañas moviendo el mapa en zoom 12+ sin caché.
- `workflow_dispatch` de todos los scrapers el mismo día.

## Monitoreo

Usage en [Supabase → Usage](https://supabase.com/dashboard/org/_/usage). Objetivo del mes: egress < 4 GB, logs < 0,8 GB con la configuración anterior.