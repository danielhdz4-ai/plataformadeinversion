# Memoria del proyecto — operación 100 % CLI

> **Fuente de verdad operativa** para agentes y humanos. Todo lo repetible va por **terminal / `pnpm ops:*` / CLIs oficiales**.  
> El usuario **no** abre dashboards salvo OAuth en el móvil o decisiones de producto.  
> Cuenta canónica: **`danielhdz4-ai`**. Detalle refs: `docs/INFRA-CUENTA.md`.

---

## 1. Principios (no negociables)

| Regla | Acción del agente |
|-------|-------------------|
| **CLI primero** | `vercel`, `gh`, `git`, `supabase`, `pnpm ops:*` — nunca pedir PowerShell, clics manuales en Vercel/Stripe/GitHub salvo lo de §2. |
| **Secretos** | Solo `apps/web/.env.local` / `.env.local` (gitignore) y env del proyecto **web** en Vercel. Nunca en commits ni en este MD. |
| **Vercel JWT/keys sensibles** | Variables tipo **plain** en Vercel (`SUPABASE_*` JWT). Con `encrypted` muchas llegan vacías → `SUPABASE_UNREACHABLE`. |
| **Un proyecto Vercel** | `danielhdz4-ais-projects` / **`web`** (`prj_xdn7VWISpdrnwhWZmkACtk7nwFwe`). Prohibido crear otro. |
| **Build** | Raíz monorepo: `pnpm install` + `pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build` → `apps/web/.next`. |
| **Autoridad remota** | Push a `main` vía `node scripts/ops/git-push-main.mjs`; deploy prod suele ser **Git → Vercel** automático. |

---

## 2. Única excepción “humana” (también desde el móvil)

### Vercel CLI — login por dispositivo

Cuando `vercel whoami` no devuelve `danielhdz4-ai`:

```bash
cd apps/web
npx vercel@latest login --scope danielhdz4-ais-projects
```

1. La terminal muestra: `https://vercel.com/oauth/device?user_code=XXXX-XXXX`
2. **En el móvil** (mismo minuto): abrir ese enlace → código → **Allow Access**.
3. Comprobar: `npx vercel@latest whoami --scope danielhdz4-ais-projects` → `danielhdz4-ai`.

Tras login, el agente ejecuta sync de env / deploy. **No** hace falta pegar `VERCEL_TOKEN` si el login en la misma máquina del agente terminó bien.

Si el authorize falla: el código del navegador **debe coincidir** con el login **activo** en terminal (si caducó, repetir paso 1).

---

## 3. Catálogo `pnpm ops:*` (desde raíz del repo)

| Comando | Qué hace |
|---------|----------|
| `pnpm ops:resend:test` | Prueba envío Resend (lee `.env.local`) |
| `pnpm ops:supabase:auth-smtp` | SMTP Resend + plantillas Auth en Supabase (Management API) |
| `pnpm ops:supabase:auth-smtp:dry` | Vista previa del PATCH auth sin aplicar |
| `pnpm ops:supabase:auth-smtp:dispatch` | Dispara workflow Actions (secret `SUPABASE_ACCESS_TOKEN` + Resend local) |
| `pnpm ops:resend:vercel` | Sube vars Resend con Vercel CLI |
| `pnpm ops:resend:vercel-api` | Igual vía API + `VERCEL_TOKEN` |
| `pnpm ops:stripe:webhook` | Crea/actualiza webhook Stripe → `radarinversion.com/api/stripe/webhook` |
| `pnpm ops:stripe:vercel` | Sube vars Stripe vía API Vercel |
| `pnpm ops:stripe:vercel:dispatch` | `repository_dispatch` en GitHub (requiere `VERCEL_TOKEN` válido en Secrets) |
| `node scripts/ops/vercel-env-stripe-cli.mjs` | **Preferido** con sesión CLI: sube `NEXT_PUBLIC_STRIPE_*`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| `node scripts/ops/vercel-env-sync-local.mjs` | Sync Supabase + Resend + CRON desde local |
| `node scripts/ops/git-push-main.mjs` | Push `HEAD` → `main` con PAT canónico |

Scripts en `scripts/ops/`. Ver también `docs/STRIPE.md`, `docs/GOOGLE-SETUP.md`.

---

## 4. Flujos estándar (agente)

### 4.1 Stripe live (Checkout + webhook)

1. Claves en `apps/web/.env.local` (gitignore).
2. `pnpm ops:stripe:webhook` (si hay que recrear endpoint).
3. `vercel whoami` → si falta login, §2.
4. `node scripts/ops/vercel-env-stripe-cli.mjs`.
5. Redeploy prod: `git commit --allow-empty && node scripts/ops/git-push-main.mjs` **o** esperar auto-deploy en push a `main`.
6. Verificar:

```bash
curl -sS -X POST https://radarinversion.com/api/stripe/checkout \
  -H 'Content-Type: application/json' -d '{"plan":"starter"}' | head -c 200
# → debe incluir "url":"https://checkout.stripe.com/..."

curl -sS -X POST https://radarinversion.com/api/stripe/webhook \
  -H 'Content-Type: application/json' -d '{}'
# → {"error":"Firma ausente"} (OK). Si "Stripe no configurado" → faltan env en Vercel o redeploy.
```

### 4.2 Variables Supabase en Vercel

1. Valores en `apps/web/.env.local`.
2. Sesión Vercel (§2).
3. `node scripts/ops/vercel-env-sync-local.mjs` o API según `docs/CONEXIONES.md`.

### 4.3 Supabase schema

```bash
supabase login
supabase link --project-ref bwxyskymbgyaidhubhnt
supabase db push
```

O workflow manual **Supabase db push** (secrets en GitHub).

### 4.4 Resend

1. Vars en local → `pnpm ops:resend:vercel` (con CLI) o `pnpm ops:resend:vercel-api` (con `VERCEL_TOKEN`).

### 4.5 Google (OAuth login + Search Console)

`docs/GOOGLE-SETUP.md` — Cloud Console + Supabase provider; meta `google-site-verification` ya en `apps/web/app/layout.tsx`.

### 4.6 Salud producción

```bash
curl -sS https://radarinversion.com/api/health
curl -sS -o /dev/null -w "%{http_code}\n" https://radarinversion.com
```

Esperado: `ok:true`, `db:true`, `listingsCount > 0`.

---

## 5. GitHub CLI

```bash
gh auth status   # debe ser danielhdz4-ai
gh pr list
gh run list -R danielhdz4-ai/plataformadeinversion
```

Push canónico: **`node scripts/ops/git-push-main.mjs`** (no pedir al usuario que haga `git push`).

Workflow **Sync Stripe env to Vercel**: `repository_dispatch` tipo `sync-stripe-vercel` — solo si `secrets.VERCEL_TOKEN` en GitHub es válido; si `invalidToken`, usar CLI §2 + `vercel-env-stripe-cli.mjs`.

---

## 6. Vercel CLI (referencia rápida)

| Comando | Uso |
|---------|-----|
| `vercel whoami --scope danielhdz4-ais-projects` | Cuenta activa |
| `vercel link --project web --scope danielhdz4-ais-projects --yes` | Enlace `apps/web` |
| `vercel env ls --scope danielhdz4-ais-projects` | Listar env (nunca loguear valores) |
| `vercel env add KEY production --force --value "..."` | Una variable |

**Prohibido:** desplegar desde `apps/web` con `vercel deploy` sin build de monorepo (falla `pnpm install` en subcarpeta). Producción: **push a `main`** o `scripts/ops/deploy-main.mjs` con token válido.

---

## 7. Checklist tras cambiar env en Vercel

- [ ] `vercel env ls` muestra las claves nuevas
- [ ] Redeploy prod (push vacío a `main` o redeploy en dashboard si no hay CLI)
- [ ] `/api/health` OK
- [ ] Prueba funcional (Stripe checkout, email, login Google si aplica)

---

## 8. Dónde encaja cada doc

| Documento | Contenido |
|-----------|-----------|
| **Este archivo** | Memoria operativa CLI / agente |
| `docs/INFRA-CUENTA.md` | IDs proyecto, URLs, dominio |
| `docs/CONEXIONES.md` | Checklist conexiones primera vez |
| `docs/STRIPE.md` | Cobro y webhook |
| `docs/GOOGLE-SETUP.md` | Google OAuth + Search Console |
| `.cursor/rules/plataformadeinversion-ops.mdc` | Reglas always-on del agente |
| `.cursor/rules/vercel-deploy-canonico.mdc` | Vercel una cuenta, un proyecto |

---

## 9. Meta-instrucción para el agente

1. Leer **este archivo** ante tareas de infra, env, deploy, Stripe, Resend, DNS.
2. Ejecutar CLIs; si falla auth Vercel → §2 y un solo intento coordinado (código + móvil).
3. **No** alargar esperas >2–3 min sin informar al usuario.
4. Verificar con `curl` / health antes de dar por cerrado.
5. Actualizar este MD si se añade un nuevo `pnpm ops:*` o flujo recurrente.