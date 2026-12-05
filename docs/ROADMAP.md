# Roadmap vivo — Radar Inversión

> Documento operativo. Se actualiza con cada bloque de trabajo.
> Última revisión: 2026-12-03. Prioridades: `docs/SIGUIENTE-PRIORIDADES.md`.  
> **Bloques A–E (escáner + veracidad + alertas):** `docs/ROADMAP-PROMPT-GENERAL.md`.

## Estado actual (resumen)

| Área | Estado | Notas |
|---|---|---|
| Inventario nacional | 🟢 33.900 anuncios | Solvia, Hipoges, Altamira, Servihabitat, Fotocasa, Pisos.com, Habitaclia, Kelify |
| Mapa / PostGIS | 🟢 | Polígonos CP y zona con índice GiST, clusters, layouts split/map/list |
| Ficha de inmueble | 🟢 | Resumen, inversión, mercado, Catastro; comparables de alquiler |
| Valoración | 🟢 corregida | Mediana €/m² del CP + notariado real; descartes >35 % |
| Renta / ROI | 🟢 corregido | €/m²/mes por comparables con m², CP o provincia; ROI solo con respaldo |
| Alquiler con CP | 🟢 1.024/1.500 | Extraído del slug de pisos.com + scraper corregido |
| Catastro | 🟢 nuevo job masivo | OVC abierto: RC + superficie + año por anuncio con CP |
| INE | 🟡 / 🔴 episodio | 8 870 secciones 08+28 en BD; portal/API a menudo caído → `watch-ine.yml` |
| Notariado | 🟡 108 CPs | 30 CPs Tier 1 activos; portal reescrito, falta adaptar scraper |
| Datos oficiales P0 (`official_market_stats`) | 🟡 | Job `sync-official.mjs`: MIVAU VDP001 (SERPAVI municipal) + VDP003/004/006 + INE/Registradores opcional |
| Dark / light | 🟢 | Auditoría de contraste: opacidades < 60 % eliminadas |
| Imágenes | 🟢 | Proxy con fallback, 52/56 OK; resto son anuncios sin foto |

---

## P0 — Datos fiables (en curso)

| # | Tarea | Estado |
|---|---|---|
| P0.1 | Job masivo de Catastro (OVC abierto, cobertura de superficie ~98 %) | 🟢 activo, 2 pasadas/día |
| P0.2 | Usar superficie catastral (solo vivienda 18–1.000 m²) cuando falta m² | 🟢 |
| P0.3 | `rent_reference_for_cp` + caché `rent_stats_by_postal` | 🟢 prod |
| P0.4 | Notariado real por CP — portal en mantenimiento (bloquea con 502 desde 29/11) | 🔴 externo |
| P0.4b | Los CPs estimados ya no inflan descuentos ni valoraciones | 🟢 |
| P0.5 | Rehacer scraper penotariado (portal nuevo) | 🔴 |
| P0.6 | Cobertura de censo INE: pasar de 4 a ~3.000 secciones | 🟡 08+28 hechas; Tier 1 en espera de INE (`watch-ine`) |
| P0.7 | Superficie del anuncio incoherente con Catastro (>40 %): se valora con la oficial | 🟢 |
| P0.8 | **SERPAVI** (MIVAU VDP001 municipal) → ficha con contraste vs renta estimada | 🟢 datos en Supabase; cron `sync-official-csv` |
| P0.9 | Tier 1 provincial en ficha (VDP003/004/006 + Registradores) | 🟢 (PR #33) |

## P1 — Detección de oportunidades

| # | Tarea | Estado |
|---|---|---|
| P1.1 | Scoring v2: descuento, renta defendible, antigüedad, barrio | 🟢 |
| P1.2 | Pre-cálculo diario de ranking sobre todo el inventario | 🟢 |
| P1.3 | Detección de bajadas de precio (histórico por anuncio) | 🟢 |
| P1.4 | Subastas (BOE / Portal de Subastas) como canal distinto | 🔴 |
| P1.5 | Alertas por email (Resend, dominio `radarinversion.com` verificado): instante / diario / semanal, baja con un clic | 🟢 |

## P2 — Cobertura de inventario

| # | Tarea | Estado |
|---|---|---|
| P2.1 | Nuevos portales: **Altamira** (API JSON, 550 Madrid) y **Servihabitat** (Madrid/Barcelona/Valencia) 🟢 · Casaktua 503, Aliseda requiere firma JS, Anida sin web propia => pendientes | 🟡 |
| P2.2 | Alquiler: portales con CP y m² para completar el cotejo por barrio | 🔴 |
| P2.3 | Cobertura provincial completa (actual: 630 CPs, 30.000 activos) | 🟡 |
| P2.4 | Deduplicación cross-portal (mismo inmueble en 2 portales) | 🟡 |

## P3 — Producto / UX

| # | Tarea | Estado |
|---|---|---|
| P3.1 | Copiloto de inversión por inmueble (Gemini integrado) | 🟡 |
| P3.1b | Ficha a pantalla completa (full-bleed, sin márgenes laterales) | 🔴 |
| Copiloto de inversión por inmueble (Gemini integrado) | 🟡 |
| P3.2 | Comparador de 2–4 inmuebles | 🟢 |
| P3.3 | Informe PDF de inversión con branding | 🔴 |
| P3.4 | Landing pública + SEO (por CP, ciudad, provincia) | 🔴 |
| P3.5 | Modo mapa con heatmap de rentabilidad por CP | 🟡 |
| P3.6 | Calculadora de reforma y costes de compra por CCAA | 🟡 |

## P4 — Negocio

| # | Tarea | Estado |
|---|---|---|
| P4.1 | Plan de precios (free / pro), límites de scan | 🟡 PR #6 (sin Stripe) |
| P4.2 | Onboarding guiado con primer scan en < 60 s | 🔴 |
| P4.3 | Métricas de producto (activación, retención, scans/semana) | 🔴 |
| P4.4 | Términos, privacidad y avisos legales de datos oficiales | 🟡 |
| P4.5 | Captación propietarios `/vender`, leads, CRM admin, ficha ciega | 🟡 PR #7; SQL aplicado; Resend cableado en local; falta sync Vercel prod |
| P4.6 | Cobro real (Stripe ↔ `subscriptions`) | 🔴 |

---

## Prioridad crítica (orden sugerido, nov 2026)

1. **Producción captación:** leads en prod + `pnpm ops:smoke:owner-lead` → info@; CRM admin (rama 09) si falta merge #7.
2. **Monetización:** merge [PR #6](https://github.com/danielhdz4-ai/plataformadeinversion/pull/6) tras migraciones `subscriptions` / `admin_access` en Supabase; luego Stripe.
3. **Credibilidad datos:** notariado (portal caído), censo INE masivo, `rent_reference_for_cp` en prod.
4. **Operación leads:** CRM admin con estados/notas (rama 09); guías largas y PDF ficha ciega = siguiente contenido.
5. **Calidad:** tests API leads + Lighthouse en preview antes de merge grande.

---

## Fuentes gratuitas verificadas

| Fuente | Qué aporta | Acceso |
|---|---|---|
| Catastro OVC (`ovc.catastro.meh.es`) | RC, superficie, uso y año por coordenadas | JSON abierto, sin clave |
| Catastro descarga masiva (CAT) | Anuncios/edificios por provincia | Requiere Cl@ve/certificado |
| INE API (`servicios.ine.es/wstempus`) | IPV, IPVA, censo, renta media | JSON abierto, sin clave |
| MIVAU VDP006 | €/m² de vivienda libre por provincia | CSV abierto |
| Notariado (penotariado.com) | Precios de escrituras por CP | Público sin API; scraper en revisión |
| OpenStreetMap / Overpass | Vivienda y equipamientos por zona | Abierto con límite de uso |

## Criterios de calidad (gates)

1. Ningún ROI visible sin fuente de renta (comparables con m² o CP).
2. Ninguna valoración con desviación > 35 % respecto al precio del anuncio.
3. Ningún anuncio a < 380 €/m² o con superficie < 20 m² en el feed residencial.
4. Contraste mínimo AA en claro y oscuro.
5. Ningún error técnico visible al usuario.
