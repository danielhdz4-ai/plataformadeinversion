# Hoja de ruta — Prompt general (3 dic 2026)

> Sustituye al prompt 14 (escáner) e integra alertas, ficha y calidad de datos.  
> Reglas: **un PR por bloque**, tests, migraciones reversibles, coste cero, verdad antes que cobertura.

## Estado de bloques

| Bloque | Contenido | Estado | PR / notas |
|--------|-----------|--------|------------|
| **A1** | Polígono paginado, estados, `/results` | 🟢 prod (`main` 7d7bd2f, 3 dic) | #50 merge directo a `main`; migración SQL aplicada |
| **A6** | Verificación post-A1 | 🟡 parcial | A6.1–A6.2 en prod (#51); A6.3–A6.8 pendientes |
| **A2** | Modos 400 flip/sublease; `buy` sin ROI=0 | 🟡 | PR `cursor/scan-block-a2-a4-d52e` |
| **A3** | `grossRoiForDisplay` en ranking scan | 🟡 | mismo PR |
| **A4** | Límites polígono, Cerca de mí, responsive | 🟡 | mismo PR (rate limit pendiente) |
| **A5** | `qa-scanners.mjs` en CI semanal | 🟡 | workflow `qa-scanners-weekly.yml` |
| **B1–B5** | Score único, valoración v2, modal coherente | 🔴 | PR 3+ |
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