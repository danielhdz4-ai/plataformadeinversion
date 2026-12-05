# PROMPT 17 — Landings SEO (implementación)

## Flag

- `SEO_LAUNCH=on` (**default**): landings L1–L5 con `index,follow`.
- `SEO_LAUNCH=off`: fuerza `noindex,follow` (rollback temporal).

## URLs construidas (L1–L5)

| ID | URL | Archivo |
|----|-----|---------|
| L1 | `/pisos-de-banco` | `app/(marketing)/pisos-de-banco/page.tsx` |
| L2 | `/pisos-de-banco/valencia` (+ madrid, barcelona, …) | `pisos-de-banco/[provincia]/page.tsx` |
| L3 | `/como-saber-si-un-piso-esta-por-debajo-de-mercado` | idem |
| L4 | `/herramientas/calculadora-rentabilidad-alquiler` | existente + gate SEO |
| L5 | `/plataforma-para-invertir-en-pisos` | idem |

## Datos

- Contadores: RPC `catalog_stats` vía `getListingsCount()`.
- Tarjetas: `loadShowcaseVerified` — solo `opportunity_discount_verified`, conf A/B, dedup foto.

## Eventos

- Tabla `landing_events` + `POST /api/events`.

## Sitemap

- `indexableSeoPaths()` lista L1–L5 si `SEO_LAUNCH` activo (umbral ≥15 solo calidad de tarjetas, no robots).

## Páginas para indexar (cuando gate + flag)

Tras `SEO_LAUNCH=on` y G1–G10 PASS, el sitemap incluirá automáticamente las rutas que cumplan umbral. Revisar en prod:

```bash
curl -s https://radarinversion.com/sitemap.xml | grep pisos-de-banco
```