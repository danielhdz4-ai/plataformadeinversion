# Correo transaccional (Resend)

## Variables

| Variable | Uso |
|----------|-----|
| `RESEND_API_KEY` | API Resend (prod: Vercel `encrypted` o GitHub Secret) |
| `EMAIL_FROM` | Remitente verificado, p. ej. `Radar Inversión <alertas@radarinversion.com>` |
| `CONTACT_TO_EMAIL` | Buzón ops para leads y respuestas (`info@radarinversion.com`) |
| `OPS_ALERT_EMAIL` | Alertas de uptime y scrape (jobs) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Email en footer, legal y `mailto:` |
| `SMTP_ADMIN_EMAIL` | Admin SMTP Supabase Auth (avisos internos; por defecto `info@radarinversion.com`) |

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

Layout y marca: `brand-layout.ts` (cabecera oscura + logo ` /brand/logo-email.png`). Ciclo de vida: `lifecycle-templates.ts`. Supabase Auth comparte el mismo layout vía `scripts/ops/lib/email-brand-layout.mjs`.

## Idempotencia bienvenida

`user_metadata.welcome_email_sent_at` evita reenviar el correo de bienvenida.

## Supabase Auth (confirmación y contraseña)

Los correos de **confirmar registro**, **magic link**, **recuperar contraseña** y avisos de seguridad los envía **Supabase Auth** vía SMTP de Resend (misma marca HTML).

```bash
# Vista previa (sin escribir)
pnpm ops:supabase:auth-smtp:dry

# Aplicar en proyecto bwxyskymbgyaidhubhnt
pnpm ops:supabase:auth-smtp
```

Requiere en `.env.local`:

- `SUPABASE_ACCESS_TOKEN` (Account → Access Tokens)
- `RESEND_API_KEY` y `EMAIL_FROM` (mismo remitente que la app)

Plantillas generadas en `scripts/ops/lib/supabase-auth-email-templates.mjs` (variables Go `{{ .ConfirmationURL }}`, `{{ .Token }}`, …).

Tras aplicar: Auth → Rate limits en el dashboard si necesitas más de ~30 correos/hora en el primer despliegue SMTP.

### Aplicación automática (CI)

Workflow **Sync Supabase Auth SMTP (Resend)** en GitHub Actions. Disparo desde el agente o local:

```bash
pnpm ops:supabase:auth-smtp:dispatch
```

Requiere el secret **`SUPABASE_ACCESS_TOKEN`** en el repo (mismo que `supabase-db-push`). Si falta:

```bash
# Tras pegar sbp_… en apps/web/.env.local (solo gitignore)
node scripts/ops/gh-secret-from-env.mjs SUPABASE_ACCESS_TOKEN
```

O añade el token en **Cursor → Secrets** como `SUPABASE_ACCESS_TOKEN` y vuelve a lanzar el agente.

## Notas

- Dominio `radarinversion.com` debe estar verificado en Resend para `EMAIL_FROM` de producción.