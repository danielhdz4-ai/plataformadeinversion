# Correo transaccional (Resend)

## Variables

| Variable | Uso |
|----------|-----|
| `RESEND_API_KEY` | API Resend (prod: Vercel `encrypted` o GitHub Secret) |
| `EMAIL_FROM` | Remitente verificado, p. ej. `Radar Inversión <alertas@radarinversion.com>` |
| `CONTACT_TO_EMAIL` | Buzón ops para leads y respuestas |
| `OPS_ALERT_EMAIL` | Alertas de uptime y scrape (jobs) |

Sincronizar a Vercel: `pnpm ops:resend:vercel` (sesión `danielhdz4-ai`). Prueba: `pnpm ops:resend:test`.

## Plantillas (`apps/web/lib/email/`)

| Momento | Función plantilla | Envío | Tag Resend |
|---------|-------------------|-------|------------|
| Alta / primer login | `accountWelcomeEmail` | `auth/callback`, `POST /api/me/welcome` | `account-welcome` |
| Plan activado (Stripe) | `planActivatedEmail` | Webhook `checkout.session.completed` | `plan-activated` |
| Suscripción cancelada | `planCanceledEmail` | Webhook `customer.subscription.deleted` | `plan-canceled` |
| Scan completado | `scanCompleteEmail` | `notifyScanCompleteIfRequested` | `scan-complete` |
| Lead propietario (/vender) | `ownerLeadAckEmail` / ops | `lib/leads/notify` | `lead-owner-*` |
| Lead inversor | `investorLeadAckEmail` / ops | `lib/leads/notify` | `lead-investor-*` |
| Alerta creada | `alertWelcomeEmail` | `sendAlertWelcome` | `alert-welcome` |
| Digest oportunidades | `alertDigestEmail` | Cron `email-alerts-digest` | — |
| Bajada de precio | `priceDropEmail` | Alertas | — |

Layout y marca: `brand-layout.ts`. Ciclo de vida: `lifecycle-templates.ts`.

## Idempotencia bienvenida

`user_metadata.welcome_email_sent_at` evita reenviar el correo de bienvenida.

## Notas

- La confirmación de correo al registrarse la envía **Supabase Auth** (no Resend), salvo que configures SMTP de Resend en el proyecto Supabase.
- Dominio `radarinversion.com` debe estar verificado en Resend para `EMAIL_FROM` de producción.