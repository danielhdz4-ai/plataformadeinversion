# Infra y cuenta — Plataforma de inversión

> **No incluir secretos en este archivo.** Claves en `.env.local` (local) y en Vercel / GitHub Secrets (remoto).

## Identidad

| Servicio | Cuenta / scope |
|----------|----------------|
| GitHub | `danielhdz4-ai` |
| Vercel | Team/usuario `danielhdz4-ai` (Hobby) |
| Supabase | Org `plataformadeinversion` |

## Supabase (producción / dev)

| Campo | Valor |
|-------|--------|
| Project ref | `bwxyskymbgyaidhubhnt` |
| URL | `https://bwxyskymbgyaidhubhnt.supabase.co` |
| Región | `eu-west-1` (West EU — Ireland) |

**Claves:** Dashboard → Project Settings → API. En app usar `NEXT_PUBLIC_SUPABASE_ANON_KEY`; jobs/Actions usar `SUPABASE_SERVICE_ROLE_KEY` solo en servidor/secrets.

**CLI:** `supabase link --project-ref bwxyskymbgyaidhubhnt`

## Vercel

> **Regla crítica (incidente 29/11/2026):** ver `.cursor/rules/vercel-deploy-canonico.mdc`.
> Cuenta única `danielhdz4-ai`, **un solo proyecto** (`web`), build desde la raíz del monorepo.
> Nunca `git reset` con cambios sin commitear. Nunca desplegar con otra cuenta.

| Campo | Valor |
|-------|-------|
| Cuenta | `danielhdz4-ai` — `administracioninmoalia@gmail.com` |
| Team | `danielhdz4-ais-projects` (`team_rHcVB3GSmR2jYuRDbivWbbHu`) |
| Proyecto | **`web`** — `prj_xdn7VWISpdrnwhWZmkACtk7nwFwe` |
| Producción | `https://web-one-blond-85.vercel.app` (+ alias de dominio) |
| Repo conectado | `danielhdz4-ai/plataformadeinversion` (`repoId: 1423212216`) |
| Build | raíz: `pnpm install` → `pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build` → `apps/web/.next` |

- Proyecto antiguo `plataformadeinversion` (`prj_az4R0dOphlvRXnmHaoXnhU9SOzIP`) **eliminado** el 29/11/2026
  (estaba conectado al mismo repo y siempre fallaba).
- **Dominio de producción: `https://radarinversion.com`** (comprado en Namecheap el 26/11/2026, expira 26/11/2027).
  - DNS en Namecheap: `A @ 216.198.79.1`, `A @ 64.29.17.1`, `CNAME www → cname.vercel-dns.com`.
  - Verificación (29/11/2026, **OK apex + www**, `verified: true` ambos):
    - `POST /v9/projects/<proj>/domains/<dominio>/verify?teamId=…` devuelve el token exacto esperado
      en el error (`incorrect_txt_record` / `missing_txt_record`). **Usar siempre ese valor**, no el
      que se copie del panel viejo.
    - TXT `_vercel` (Namecheap, Host `_vercel`): añadir una fila por dominio y pulsar **Save All Changes**
      (el ✓ de la fila no basta; sin `Save All Changes` el registro no se publica).
    - Tras propagar: `verify` → 200 y `/v6/domains/www.radarinversion.com/config` → `misconfigured: false`.
    - Un CNAME `www` duplicado (apuntando a `*.vercel-dns-0xx.com`) rompe `www`; dejar solo
      `www → cname.vercel-dns.com`.
  - `NEXT_PUBLIC_SITE_URL=https://radarinversion.com`.
- **Secretos:** los JWT de Supabase en Vercel van con `type: "plain"` (con `"encrypted"` llegan vacíos
  y la app responde `SUPABASE_UNREACHABLE`).

## GitHub

- Repo remoto (canónico): https://github.com/danielhdz4-ai/plataformadeinversion (privado).
- Vercel: proyecto canónico **`danielhdz4-ais-projects/web`** — prod https://radarinversion.com (Git conectado a repo canónico). No crear más proyectos sobre este repo.
- Secrets Actions (fase scrapers/enrich): `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, etc.

## CLI en máquina de desarrollo

Guía completa: **`docs/MEMORIA-PROYECTO-OPS.md`** (Vercel login desde móvil, `pnpm ops:*`, verificación `curl`).

| Herramienta | Estado típico | Acción agente |
|-------------|---------------|---------------|
| `gh` | Debe operar como **`danielhdz4-ai`**. Si solo aparece `danielhdz-ai` en `gh api user`, no puede crear repos en `danielhdz4-ai` hasta `gh auth login` en esa cuenta (único paso que puede requerir navegador). |
| `vercel` | Alinear con **`danielhdz4-ai`** (`vercel login` / switch team) antes de deploy. |
| `supabase` | `supabase link --project-ref bwxyskymbgyaidhubhnt` tras login CLI. |

Repo Git objetivo: **`https://github.com/danielhdz4-ai/plataformadeinversion`** (privado).

**Checklist de conexiones (Supabase schema, Vercel env, GitHub secrets):** ver **`docs/CONEXIONES.md`**.
