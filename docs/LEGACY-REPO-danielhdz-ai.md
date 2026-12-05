# Repo legado `danielhdz-ai/plataformadeinversion`

El proyecto **canónico** es **[danielhdz4-ai/plataformadeinversion](https://github.com/danielhdz4-ai/plataformadeinversion)** (Vercel, Supabase, dominio). Ver `docs/INFRA-CUENTA.md`.

El repo **`danielhdz-ai/plataformadeinversion`** es una copia antigua (último push típico ~nov 2026, commit `dcf1acb`). **No** debe usarse para deploy ni secretos nuevos.

## Correos «Run failed at startup» / «No jobs were run»

Síntoma observado (dic 2026):

- Asunto: `[danielhdz-ai/plataformadeinversion] Run failed at startup: main (dcf1acb)`
- Cuerpo: **No jobs were run**
- Workflow: path **`BuildFailed`**, id **387541494**, estado **`deleted`** (workflow fantasma con cron programado)

GitHub sigue disparando el schedule aunque el fichero ya no existe → decenas de fallos al día y notificaciones por correo.

**No afecta** a `radarinversion.com` ni al repo `danielhdz4-ai`.

## Cómo cortarlo (una vez)

Con sesión `gh` de la cuenta que **posee** el repo legado:

```bash
node scripts/ops/legacy-github-silence-danielhdz-ai.mjs
```

O manualmente:

1. https://github.com/danielhdz-ai/plataformadeinversion/settings/actions → **Disable actions**.
2. (Opcional) **Archive** el repositorio en Settings → Danger zone.
3. Dejar de **Watch** el repo en GitHub (notificaciones).
4. En Gmail, filtrar remitente `notifications@github.com` + asunto `danielhdz-ai/plataformadeinversion` si aún llegan restos.

## Prevención

- Push y CI solo a **`danielhdz4-ai`** (`node scripts/ops/git-push-main.mjs`).
- No reactivar Actions en el repo `danielhdz-ai` salvo migración puntual.