# Decisiones de ingeniería — Radar Inversión (ENGINE v2)

**Autoridad:** ingeniería de plataforma (coste cero, Supabase Free, Vercel Hobby, Actions).  
**Fecha:** 2025-12-02 (Madrid).

Estas decisiones **sustituyen** la espera explícita de producto en F2–F5 salvo gasto con licencia o legal externo.

## Objetivo

Toda cifra trazable o `null`; un motor TypeScript; UI no recalcula; ranking conservador en descuentos.

---

## Aprobado (hacemos)

| Área | Decisión |
|------|----------|
| Arquitectura | `@pi/engine` único; jobs leen `dist/`; espejos `.mjs` se borran en **F5** |
| Activación | Solo **sombra** hasta backtest + 7 días score v2; luego flag en API |
| Valoración F2 | Comps venta en BD (mismo CP → municipio), tipología, ±30 % m², mediana + elasticidad tamaño |
| Chollo | `discount_conservative ≥ 10 %` y confianza ≥ **B**; si no, visible pero fuera de Top/hero |
| Confianza UI | Grid: badge corto; ficha: rangos + A/B/C |
| ROI neto | 18 % gastos default; sliders en ficha (F5); sin prometer “neto real” en hero hasta F5 |
| ITP | Una tabla `resolveItpPct` en motor; alinear UI en F5 |
| Reforma F3 | Tabla `reno_cost_table` **manual** con fuentes citadas (ITeC/BEDEC públicos); rangos amplios |
| Score F4 | Shrinkage + percentiles por cohorte; mediana catálogo ~45 |
| Auditoría F6 | Invariantes en workflow diario + Resend si falla |
| Scraping | Mantener portales actuales; **no** ampliar Idealista ni proxies de imágenes |

---

## Descartado (fuera de alcance / demasiado caro ahora)

| Propuesta | Motivo |
|-----------|--------|
| **Licencia CYPE** | Coste y mantenimiento; rangos documentados bastan para orientación |
| **Gemini en todo el catálogo** para estado obra | Coste/latitud; F3: regex + opcional Top-50/día si hay cuota |
| **MIVAU/Registradores en tiempo real** | Integraciones pesadas; ancla notariado + comps BD primero |
| **Brecha pedido→cierre ML por zona** | Requiere histórico limpio de cierres; más adelante |
| **Recomputar UI en cliente** | Prohibido por principios; solo persistido o mismo motor en API |
| **Segundo proyecto Vercel / segundo Supabase** | Regla operación |
| **Motor dual TS + espejo .mjs** | Solo transición hasta F5 |
| **Clamp 1,6× precio** como “valoración” | Sustituido por null, needs_review o comps |
| **Renta 0,0065 × precio** como estimación | Solo bandera `yield_implausible` hasta eliminar en jobs (F3/F5) |
| **Hero/KPI con agregados no trazables** | F6: `catalog_stats` RPC del mismo origen |

---

## Orden de ejecución (ingeniería)

1. **Merge F1** → migración `listing_analysis` → sombra 48 h  
2. **F2** (esta rama): comps + elasticidad + backtest distribución descuentos  
3. **F3**: renta jerárquica + tabla reforma + quitar cap en jobs (sin cambiar feed hasta F5)  
4. **F4**: score sombra 7 días  
5. **F5**: contrato API + una UI + merge `main`  
6. **F6**: health + alertas  

**Parches prompt-12** que no dupliquen motor: degradar `rent_confidence` cuando `rent_est` = cap (SQL o job), unificar ITP en rutas públicas — en PR pequeño sobre `main` si hace falta antes de F5.

---

## Criterio de “listo para producción” (ENGINE v2 activo)

- `discount_mid > 30 %` ≤ **3 %** del catálogo (backtest F2)  
- Paridad almacenado vs motor ±0,5 pts en muestra 100 ids  
- 340+ tests `@pi/roi-engine` + tests `@pi/engine` en verde  
- `https://radarinversion.com/api/health` ok tras deploy F5  