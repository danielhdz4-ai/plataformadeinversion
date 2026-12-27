# P0 — operación (sin depender del agente)

## 1. Datos oficiales en Supabase (P0.8 / P0.9)

**GitHub** → Actions → **Sync official CSV** → **Run workflow**.

- Vacío = todas las fuentes (MIVAU VDP001–006, INE tablas, Registradores).
- Solo SERPAVI: input `sources_only` = `mivau-serpavi-vdp001`.

Secrets necesarios (ya en repo): `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

Tras OK, en Supabase deberían existir filas `official_market_stats` con `source = mivau-serpavi-vdp001`.

## 2. Censo INE por provincia (P0.6)

**GitHub** → Actions → **Sync INE census (province)**.

| CPRO | Provincia |
|------|-----------|
| 08 | Barcelona |
| 28 | Madrid |
| 46 | Valencia |
| 41 | Sevilla |

Primera vez: `dry_run=true` para ver conteo sin escribir. Luego import real.

RPC requerido: `upsert_census_section_geom` (`supabase/scripts/census-sections-full.sql`).

## 3. INE (censo + tablas opcionales)

**GitHub** → Actions → **Watch INE health** (también cron diario).

Si falla: portal/API/OGC caídos (común: `ERR_HTTP2`, sin respuesta). **No** descargar CSV a mano desde ine.es hasta que pase.

Cuando verde:

1. **Sync INE census (Tier 1 provinces)** o por provincia.
2. **Sync official CSV** para tablas `ine-vte-39364` / `ine-irav-72975`.

## 4. Notariado (P0.4 / P0.5)

Portal [penotariado.com](https://www.penotariado.com) puede devolver **502** en rutas `/inmobiliario/*`.

Comprobar desde CI o local:

```bash
node scripts/ops/watch-penotariado.mjs
```

Mientras falle: valoraciones usan MIVAU VDP006 + `notary_stats` estimados (`es_estimado=true`). Cuando vuelva: `PENOTARIADO_FETCH=1` en **sync-notary-tier1.yml**.

## Orden recomendado esta semana

1. Run **Sync official CSV**.
2. Run **Sync INE census** `08` luego `28`.
3. Monitor **watch-penotariado** hasta verde → reactivar fetch notarial.

## 5. Runbook datos → vitrina (`feed_showcase` v17)

**Embudo por portal (sin tocar umbrales G2):**

```bash
node --env-file=.env.local scripts/ops/portal-g2-funnel.mjs
```

Etapas: activos → `is_listable` → `listing_analysis` v2-shadow-0.4.2 → confianza A/B → renta trazable → G2 verificado → filas `valid` v17 → cupo/dedupe/frescura → `feed_showcase.verified`.

**Cuello típico hoy:** Fotocasa concentra listables pero muchos caen en `discount_verified=false` (notariado/INE por CP) o en `valid` v17 (descuento &lt;8 % sin ROI≥6 con ≥3 comps). Idealista/habitaclia con 0 activos = sin ingestión CI. Pisos.com: activos altos pero `is_listable` casi cero (`sqm`, `discount`, `valuation`, `rent_basis`).

**Ciclo de impacto (coste cero):**

1. `ENGINE_V2=1 node --env-file=.env.local scripts/jobs/backfill-engine-v2-listables.mjs --limit=500` (prioriza `ENGINE_BACKFILL_PORTALS=fotocasa,...`).
2. `ENGINE_V2=1 node --env-file=.env.local scripts/jobs/analyze-listings-shadow-pages.mjs` (recencia).
3. `node scripts/jobs/bootstrap-notary-from-listings.mjs` / `sync-notary-estimated-all-cp.mjs` si faltan CP.
4. `sync-listable` / tier1 scrapes (pisos + Fotocasa + habitaclia workflow `scrape-p1-portals.yml`).
5. El backfill/shadow llaman `rpc('refresh_feed_showcase')` — **no SQL manual** si la migración v17 está aplicada.

**Gate producción:** `pnpm verify:prod` — `FEED_MIN=300`, `CHOLLOS_MIN=15`, `FEED_PORTAL_MAX_PCT=60` (fail diversidad cuando hay ≥300 verificados). Siguiente escalón: `FEED_MIN=1000`.

**SQL manual:** solo si `refresh_feed_showcase` no existe en prod o hay que aplicar una migración nueva; entonces pegar bloque en Supabase SQL Editor y registrar en `supabase/manual/p0-prod-sql-registry.md`.