# Stripe — Radar Inversión

## Variables

| Variable | Uso |
|----------|-----|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Clave pública `pk_live_…` |
| `STRIPE_SECRET_KEY` | Clave secreta o restringida `sk_live_…` / `rk_live_…` (servidor) |
| `STRIPE_WEBHOOK_SECRET` | Firma del endpoint `whsec_…` |
| `STRIPE_PRICE_STARTER` / `STRIPE_PRICE_PLUS` | Opcional; si faltan, Checkout usa `price_data` (29 € / 39 €) |

Guardar en `apps/web/.env.local` y subir a Vercel:

```bash
pnpm ops:stripe:vercel
```

(Requiere `VERCEL_TOKEN` en `.env.local` o sesión `vercel login` como `danielhdz4-ai`.)

Si el secret `VERCEL_TOKEN` de GitHub está caducado, renovarlo en [vercel.com/account/tokens](https://vercel.com/account/tokens)
(team **danielhdz4-ais-projects**) y ejecutar `pnpm ops:stripe:vercel:dispatch` — el workflow
**Sync Stripe env to Vercel** usa ese token vía API.

## Webhook en Stripe Dashboard

URL: `https://radarinversion.com/api/stripe/webhook`

Eventos: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.

Copiar el signing secret a `STRIPE_WEBHOOK_SECRET` y volver a ejecutar `pnpm ops:stripe:vercel`.

Si el webhook aún no está activo, tras pagar Checkout redirige a Configuración y `/api/stripe/confirm` sincroniza el plan.

## Claves restringidas

Si usas `rk_live_…`, habilita en Stripe permisos de Checkout, Customers, Subscriptions y Billing Portal.