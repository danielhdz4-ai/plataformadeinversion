# Hoja de ruta — Prompt general (3 dic 2026)

> Sustituye al prompt 14 (escáner) e integra alertas, ficha y calidad de datos.  
> Reglas: **un PR por bloque**, tests, migraciones reversibles, coste cero, verdad antes que cobertura.

## Estado de bloques

| Bloque | Contenido | Estado | PR / notas |
|--------|-----------|--------|------------|
| **A1** | Polígono paginado, estados, `/results` | 🟢 prod (`main` 7d7bd2f, 3 dic) | #50 merge directo a `main`; migración SQL aplicada |
| **A6** | Verificación post-A1 | 🟡 parcial | A6.3–A6.5 prod; UI «dudosos» + metadatos en filtros; backfill histórico pendiente |
| **A2–A5** | Modos, ranking, polígono, QA semanal | 🟢 prod | A4 rate limit hora en `main` (crear + ejecutar) |
| **B1** | Score/descuento persistido en UI | 🟡 | PR `cursor/score-unified-b1-d52e` |
| **B5** | Modal = feed (mismo resolver) | 🟡 | mismo PR |
| **A6.3–A6.5** | Geo, precio dudoso, dedupe en ranking | 🟡 | PR `cursor/scan-data-quality-a6-d52e` |
| **B2** | Valoración v2 sombra + backtest semanal | 🟡 | migración provenance aplicada prod; sync job + backtest 7d |
| **B3–B4** | Renta/reforma/datos jobs | 🔴 | tras 7d backtest verde |
| **C** | Ficha inversión completa | 🔴 | tras B1 |
| **D** | Alertas, pop-ups, retención | 🔴 | D1–D3 tras B1 |
| **E** | Rendimiento, SEO, golden tests | 🟡 | continuo |

## Orden de PRs (resumen)

1. A1 — hecho en prod.
2. **A6 follow-up + A2 + A3 + A4 + A5** — siguiente.
3. B1 + B5.
4. B2 + B3 + B4 (sombras).
5. C ∥ D1–D3.
6. D4–D6, E.
7. Stripe tras backtest.

## Aceptación A1 (prod)

Escáneres **nuevos** OK (Madrid 28013, Valencia, Sevilla, Málaga: `zoneTotal` &gt; 1000, `/results` &lt; 5 s).  
Pendiente hasta A6: pins == `resultTotal` en mapa, re-run históricos, geocalidad, plausibilidad precio.

## Lo NO verificado (heredado del prompt)

Jobs scrape/ingest en Actions, ubicación GPS, fichas ruina/subasta sin flags en feed, PRs #41/#42/#44/#48/#49, límites Realtime/push en free tier.

Detalle completo: mensaje «PROMPT GENERAL» en el agente del 3 dic 2026 (transcript `bc-fcce2637-4763-4562-aeb4-5b7db3e9d52e`).