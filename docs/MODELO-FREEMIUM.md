# Modelo freemium — Radar Inversión

## Plan Gratis (vista previa)

- Navegar la plataforma y conocer el flujo (scan, mapa, calculadora básica).
- **Hasta 10 oportunidades** visibles en el escaparate nacional.
- Resumen de inmueble **sin** análisis de mercado completo (comparables, notariado, INE).
- **Sin** enlace al anuncio original en el portal.
- **Sin** ficha completa a pantalla completa.
- **Sin** análisis IA ni exportación CSV.

## Planes de pago (Starter / Plus)

- Escaparate completo, fichas, análisis de mercado, enlaces a publicaciones originales.
- Análisis IA (cuotas mensuales según plan).
- Exportación, alertas y límites ampliados (ver `lib/plans.ts`).

## Implementación técnica

- Permisos: `lib/platform/entitlements.ts`.
- API: `GET /api/me/entitlements`; recorte en `api/opportunities`, `api/listings/*`, `api/listings/summary`.
- UI: `useEntitlements()`, `PaywallCard`, banner en cabecera de la app, checklist `FreemiumOnboarding` en inicio.
- Onboarding: `POST /api/me/onboarding` guarda pasos en `user_metadata.onboarding_steps` (`explore`, `listing`, `scan`, `plans`).