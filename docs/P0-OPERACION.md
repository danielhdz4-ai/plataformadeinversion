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