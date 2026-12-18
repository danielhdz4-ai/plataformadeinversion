# Planes vs implementado (Prompt 22 §1.5)

Fuente de verdad en código: `apps/web/lib/plans-implemented.ts` + test `plans-implemented.test.ts`.

| Fila / feature | Gratis | Starter | Plus | Implementado |
|----------------|--------|---------|------|--------------|
| Escaparate | Vista previa 48 | Completo | Completo | Sí |
| Ficha oportunidad | Preview | Completa + score | + histórico precio | Sí |
| Scans / mes | 1 | 15 | Ilimitados | Sí |
| Calculadora buy-to-let | Básica | Completa | + escenarios guardados | Sí |
| Guardados | 5 | 100 | Ilimitados | Sí (lista, sin CRM) |
| Alertas email | — | 3 | Ilimitadas semanal | Sí (digest diario/semanal; límite 3 Starter en API) |
| Alquiler por habitaciones | — | — | — | No |
| Análisis IA anuncio | — | 10/mes | 100/mes | Sí |
| INE / notario por sección | — | Resumen CP | Cuando hay dato | Parcial |
| CRM ligero | — | — | — | No (decisión pendiente) |
| PDF oportunidad | — | — | — | No (calculadora: imprimir navegador) |
| Airbnb / flipping / subarriendo | — | — | — | No (`operations.ts` próximamente) |
| POIs en ficha | — | — | — | No |

**Plus:** no mostrar en tabla filas con `PLAN_ROW_IMPLEMENTED[key] === false`.

**Cobro Stripe (self-serve):** Con `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` en Vercel, `/precios`, `/app/premium`, configuración y modal de paywall muestran **Suscribirse** → Checkout.

**Próximamente (Parte 2):** PDF por inmueble, alertas diarias, escenarios sensibilidad, informe metodología sellos.