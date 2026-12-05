# P0 launch gate — evidencia y checklist (PR `cursor/launch-gate-p0-d52e`)

## Alcance del PR (solo P0)

Este PR **no** incluye L2 (G4 score/ranking) ni G1 (`catalog_stats`). Van en PRs separados para poder revertir sin tocar escáner/verified.

---

## 1. Escáner (G9)

### Causa raíz (no solo síntoma)

| Factor | Efecto |
|--------|--------|
| `listings_in_polygon_count` + paginación | Dos pasadas completas sobre el polígono |
| `l.geom::geometry && p.g` | Cast por fila → el planner **no** usa GiST en `geography(geom)` |
| Pool Supabase + polígono grande (Madrid) | `statement timeout` (~8–55 s) |

### Fix en código

- Cliente: **sin COUNT** previo; solo `listings_in_polygon_page` en bucle (`polygon-listing-ids.server.ts`).
- Presupuesto paso `zone_ids`: **50 s** dentro de `runScanForPolygon` (no es el límite de Vercel).

### Fix en SQL (`20251205195000_polygon_scan_timeout.sql`)

- Polígono en **`geography`**.
- Filtro índice: `l.geom && p.g` (operador geography).
- Exacto: `ST_Intersects(l.geom, p.g)` **sin** cast de columna.
- `listings_geom_gix` + `ANALYZE listings`.

### EXPLAIN — cómo obtenerlo (antes / después)

En máquina con `DATABASE_URL` en `.env.local`:

```bash
# Después de aplicar la migración (geography)
node --env-file=.env.local scripts/ops/explain-polygon-madrid-2km.mjs

# Simulación del plan roto (cast geometry)
node --env-file=.env.local scripts/ops/explain-polygon-madrid-2km.mjs --before-geometry-cast
```

**Criterio PASS:** en el plan “después” debe aparecer `Bitmap Index Scan` o `Index Scan` sobre `listings_geom_gix` y tiempo **Execution Time < 5000 ms** para `limit 500` en Madrid ~2 km.

> El agente cloud no tenía `DATABASE_URL` en el entorno de build; pegar aquí la salida tras aplicar SQL en Supabase.

### Vercel Hobby — `maxDuration`

| Ruta | `maxDuration` | Notas |
|------|---------------|--------|
| `POST /api/scans/[id]/run` | **300 s** | `apps/web/app/api/scans/[id]/run/route.ts` |
| Plan Hobby (default) | hasta **300 s** en rutas serverless con `maxDuration` declarado | El paso zone_ids (50 s) cabe dentro del run completo |

El timeout de **creación** del scan que viste (`scan_step_zone_ids_timeout`) ocurre en el **mismo** invocation que puede durar hasta 300 s; el cuello era PostgREST/DB, no el tope de 60 s de rutas sin `maxDuration`.

---

## 2. Verified (G2) — motor `v2-shadow-0.4.2`

### Tras deploy + SQL

1. Aplicar migraciones pendientes.
2. `pnpm --filter @pi/engine build`
3. Job sombra + sync (catálogo completo o IDs):
   ```bash
   ENGINE_V2=1 node --env-file=.env.local scripts/ops/run-with-supabase-service-role.mjs \
     node scripts/jobs/analyze-listings-shadow-pages.mjs

   # AS-363 u otros IDs:
   ENGINE_V2=1 LISTING_IDS=ee6192ee-c8d8-4e7e-aac6-d61791295de9 node --env-file=.env.local \
     scripts/jobs/analyze-listing-ids-shadow.mjs

   node --env-file=.env.local scripts/ops/verify-listing-opportunity.mjs ee6192ee-c8d8-4e7e-aac6-d61791295de9
   ```

### IDs a comprobar (salida requerida antes de cerrar P0)

| Caso | ID / criterio | Esperado |
|------|----------------|----------|
| AS-363 | `ee6192ee-c8d8-4e7e-aac6-d61791295de9` | `discountVerified=false`, `valuationMid=null`, no hero/chollo del día |
| Manresa Carme 25 | buscar por título/CP | no verificado si ratio €/m² absurdo |
| Córdoba Motril 70 | idem | idem |
| Placeholder 15.000 € | `price=15000` | excluidos Chollos + no verificado |

### Recuentos feed (300 `score_desc`)

Script sugerido (service role):

```bash
node --env-file=.env.local scripts/qa-realism.mjs
```

**PASS:** `discountVerified` con `dataConfidence=C` **= 0**; con descuento **>30 %** **= 0**; valoración/precio **>1,6** **= 0** entre verificados.

Capa lectura: `sanitizeOpportunityFields` en overlay v2 (defensa si DB stale).

---

## 3. Chollos — build y API

### Fix build Vercel

`chollos-qualify.ts` importa solo `@pi/engine/gate` (sin `node:crypto` en bundle cliente).

### Repro `/api/chollos`

Requiere cookie de sesión Supabase (Plus/Free):

```bash
# tiempo + código (sustituir cookie)
curl -sS -o /tmp/chollos.json -w "%{http_code} %{time_total}\n" \
  -H "Cookie: …" \
  "https://radarinversion.com/api/chollos?limit=120&priceMin=15000&priceMax=150000"
head -c 400 /tmp/chollos.json
```

Intermitencia posible: query pesada `order by price` + `range`; si timeout DB → 500 `DB` (no siempre UI).

---

## 4. Aviso de re-medición

Cuando **preview/prod** tenga este commit + migración SQL + sync 0.4.2, indicar **hora (Europe/Madrid)** para repetir G1–G10.