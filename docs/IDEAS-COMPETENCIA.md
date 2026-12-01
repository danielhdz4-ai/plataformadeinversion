# Ideas de referencia — Virtual Mike y Analiza Tu Piso

> **Solo inspiración** para Plataforma de inversión. No integración, no copia de marca ni pricing.  
> Fuentes: [Virtual Mike](https://www.virtualmike.ai), [informe registral](https://virtualmike.ai/informe-registral), [Analiza Tu Piso](https://www.analizatupiso.com).

---

## 1. Qué son (posicionamiento)

| | Virtual Mike | Analiza Tu Piso | Plataforma de inversión (nosotros) |
|---|--------------|-----------------|-------------------------------------|
| **Entrada** | Referencia catastral (RC) | Dirección | Polígono mapa + filtros ROI **o** RC/dirección (valoración) |
| **Output** | Informes PDF (registral, fiscal, DD) | Informe 7 ejes, score 0–100, &lt;5 min | **Ranking oportunidades** + ficha + scan |
| **Usuario** | Agente, inversor, abogado (pre-compra) | Comprador retail | Inversor patrimonial / asesor (encontrar deals) |
| **Monetización** | Pay-per-report (29 €–1.990 €) | Freemium + Pro + informe completo | (futuro) suscripción scan |

**Complementariedad:** ellos **validan un piso que ya elegiste**; nosotros **encontramos cuáles mirar**. La unión natural en producto: scan → pin → **“Profundizar este piso”** (informe tipo ATP/Mike lite).

---

## 2. Ideas adoptables (priorizadas)

### P0 — encajan con megaprompt actual

| Idea | De quién | Cómo en nuestro producto |
|------|----------|---------------------------|
| **Precio anuncio vs mercado real** | ATP blog + Notariado | Badge en ficha: “X % sobre precio m² notarial (CP)” — ya previsto Notariado |
| **Comparables tipo tasador** | ATP | Mediana **ponderada**, filtro ±20 % m², radio; mostrar N testigos con distancia — alinear `§5.1 B3` |
| **Rango valor (p25–p75)** | ATP | Además de ROI %, “precio justo estimado” banda en drawer |
| **Score 0–100 compuesto** | ATP | `opportunity_score` = f(ROI, vs notariado, confianza renta, completitud datos) — no solo ROI bruto |
| **Entrada por RC / dirección** | Virtual Mike + ROI Explorer vídeo valoración | Módulo `/app/valorar` además del scan masivo |
| **Catastro como hub** | Virtual Mike | Desde RC: superficie, año, cruce registral (si hay dato) → enrich listing |
| **Trazabilidad “50 fuentes”** | ATP marketing | UI honesta: “Catastro · INE · Notariado · comparables alquiler (N)” en ficha |

### P1 — fase informe / ficha profunda

| Idea | De quién | Cómo |
|------|----------|------|
| **Semáforo por ejes** | Mike (legal/fiscal/mercado) | Tabs drawer: Mercado 🟢 · Renta 🟡 · Datos 🟢 (sin prometer DD legal) |
| **Checklist negociación** | ATP | Bloque exportable: “argumentos con datos” (precio notarial, ITE si hay API, CE si hay) |
| **Margen negociación sugerido** | ATP | Si precio &gt; notariado +10 % → “margen sugerido −Y %” |
| **Informe PDF modular** | ATP + ROI Explorer | Secciones on/off; “Informe oportunidad” por `saved_deal` |
| **Reforma estimada €** | ATP | Input slider en calculadora (ya previsto) + hint “rango típico zona” fase 2 |

### P2 — enriquecimiento oficial (bloques opcionales)

| Idea | De quién | Fuente / nota |
|------|----------|----------------|
| ITE / edad edificio | ATP | Reglas por CCAA (45/30/50 años); alerta si edificio “viejo” sin dato ITE |
| ZBE, inundación, radón | ATP | APIs/datos abiertos MITMA, CTE — solo si gratis y estable |
| Licencia turística | ATP | Municipal — fase lejana |
| Subvenciones reforma | ATP | Enlace informativo, no motor |

### No prioritario (otro negocio)

- Compra de **nota simple** y explicación registral de pago (Mike 29 €).
- Due diligence legal 499 €+.
- Sustituir notario/abogado.

---

## 3. Metodología comparables (ATP → spec técnica)

Para `packages/roi-engine` / precompute:

1. Filtrar alquileres/ventas testigo: mismo `city`, m² ±20 %, misma tipología (habitaciones ±1).
2. Convertir a €/m²; ajustes opcionales: planta, ascensor (ATP cita ~4–10 %).
3. **Mediana ponderada** por similitud (distancia + Δm²), no media simple.
4. Renta conservadora: mediana × 0,85 (ya en megaprompt).
5. UI: lista “Testigos (8)” con foto, precio, distancia — como ROI Explorer comparables tab.

---

## 4. Flujo producto híbrido (idea estratégica)

```text
Explorar mapa España → Scan ROI → Click pin
    → Ficha: ROI + comparables + vs Notariado
    → [Profundizar] → RC/dirección → bloques ATP-lite (score, alertas físicas/urbanísticas free data)
    → Guardar / PDF / calculadora apalancamiento
```

Mantiene diferenciación: **descubrimiento masivo** primero; **due diligence light** en el activo elegido.

---

## 5. Copy / UX que funciona (ATP)

- “Lo que no ves puede costarte €15.000” → nosotros: “Lo que no calculas te come el ROI”.
- Informe en minutos → nosotros: “Scan en segundos (datos precomputados)”.
- Sin registro obligatorio en ATP → considerar **1 scan guest** con límite (retención vs abuso B12).

---

## 6. Promover a requisito (cuando el usuario diga “adoptada”)

Mover ítems P0 a `MEGAPROMPT.md` §5.1 o §7:

- [ ] `opportunity_score` 0–100  
- [ ] Banda p25–p75 valor venta  
- [ ] `/app/valorar` por RC  
- [ ] Checklist negociación en export PDF  

---

## 7. Referencias

- Virtual Mike informe registral: https://virtualmike.ai/informe-registral  
- Virtual Mike legal/fiscal: https://virtualmike.ai/informe-legal-fiscal-urbanistico  
- Analiza Tu Piso: https://www.analizatupiso.com  
- Blog comparables ATP: https://www.analizatupiso.com/blog/como-valorar-piso-testigos-comparables  
- Blog precio real vs portal: https://www.analizatupiso.com/blog/precios-reales-compraventa-vs-oferta-diferencia  
- ROI Explorer (referencia UX scan / ficha): https://roiexplorer.com/es  

---

## 8. ROI Explorer (dic 2026) — qué tomar y qué no

Análisis a partir de capturas del usuario (scan Hospitalet / ficha con tabs IA, ROI, Barrio). **No es hoja de ruta duplicada:** los entregables están numerados en `ROADMAP.md`.

### Patrones útiles (adoptar adaptados)

| Patrón | Utilidad para Radar Inversión | Roadmap |
|--------|------------------------------|---------|
| Scan 3 paneles (lista \| mapa \| detalle) | Menos clics entre ranking y decisión | P3.7 |
| ROI % en pins del mapa | Ver rentabilidad sin abrir cada ficha | P3.8 |
| Tarjeta densa (score, ROI, reforma, confianza) | Misma info que ya calculamos, más visible | P3.9 |
| Tabs ficha: Resumen, IA, ROI, Comparables, Evolución, Barrio | Estructura mental del inversor | P3.7 (+ componentes actuales) |
| Desglose score por ejes (precio, renta, demo, riesgo) | Confianza y transparencia vs caja negra | P3.12 |
| Comparables con distancia y mini-mapa | Defender renta estimada | P3.13 |
| Reforma con partidas + rango € | Due diligence light | P3.14, P3.6 |
| Evolución venta/alquiler €/m² | Contexto de ciclo | P1.6 (notariado, no Idealista) |
| Gauge precio vs media CP | Storytelling “caro/barato” | P1.7 |
| Notariado + demografía en tab Barrio | Premium creíble en España | P0.6, notariado P0.4–P0.5 |
| SERPAVI / índice alquiler oficial citado | Contraste renta estimada vs referencia pública | P0.8 |
| Export / repetir scan / alerta desde scan | Retención y flujo pro | P3.11, P4.7 |
| Heatmap / hex en zona de scan | Densidad de oportunidades | P3.5 |
| Data Lab por territorio y capas | Explorar macro sin ser clon | P3.16 |
| POIs (transporte, equipamientos) en “Lugar” | Fortalezas IA con datos medibles | P3.15 |

### Ya cubierto (solo mejorar presentación)

- `ListingSummary`: comparables, `neighborhood`, `notary`, `priceEvolution`, `demographics`, `opportunity`.
- IA Gemini: `globalScore`, fortalezas/riesgos, reforma, revalorización (`listing-analysis-types`).
- Freemium, alertas, scoring v2, Tier 1 oficial en cron (`official_market_stats`).

### Descartar o diferenciar

- Multi-país; gráficos mensuales Idealista sin licencia; copy y estética calcada; paywall con números inventados.
- **Apostar:** inventario bancos/portales propio, escrituras/notariado, Catastro, subastas (P1.4), dedup cross-portal (P2.4), trazabilidad de fuente en UI.

### Orden de implementación sugerido

Ver tabla final en `ROADMAP.md` → **Backlog inspiración ROI Explorer**.
