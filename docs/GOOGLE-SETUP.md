# Google — Radar Inversión

Guía para **login con Google** (Supabase), **Search Console** (SEO) y enlace con **Gemini** (ya documentado en `docs/IA-GEMINI.md`).

Cuenta recomendada: la misma que infra (`administracioninmoalia@gmail.com` o `danielhdz4-ai`), para no dispersar proyectos.

---

## 1. Login con Google (OAuth) — lo más habitual

La web ya tiene el botón **«Continuar con Google»** (`GoogleButton`). Falta el **cliente OAuth** en Google Cloud y activarlo en Supabase.

### 1.1 Crear o elegir proyecto en Google Cloud

1. Abre [Google Cloud Console](https://console.cloud.google.com/).
2. Arriba: **Select a project** → **New project**.
3. Nombre sugerido: `Radar Inversion` o `plataformadeinversion`.
4. Crear y seleccionar ese proyecto.

### 1.2 Pantalla de consentimiento OAuth

1. **APIs & Services** → **OAuth consent screen**.
2. **User type:** External (público; usuarios con cuenta Google).
3. App name: `Radar Inversión`, correo de soporte: `info@radarinversion.com`.
4. **Authorized domains:** añade  
   `radarinversion.com`  
   `supabase.co` (requerido para el callback de Supabase).
5. Guardar (scopes por defecto `email`, `profile`, `openid` bastan para login).

### 1.3 Credenciales OAuth (cliente web)

1. **APIs & Services** → **Credentials** → **Create credentials** → **OAuth client ID**.
2. Type: **Web application**.
3. Name: `Supabase Auth — Radar Inversión`.

**Authorized JavaScript origins** (una por línea):

```text
http://localhost:3000
https://radarinversion.com
https://www.radarinversion.com
```

**Authorized redirect URIs** (importante: solo el de Supabase, no `/auth/callback` de Next):

```text
https://bwxyskymbgyaidhubhnt.supabase.co/auth/v1/callback
```

4. Crear → copia **Client ID** y **Client secret** (no commitear).

### 1.4 Supabase

1. [Supabase Dashboard](https://supabase.com/dashboard/project/bwxyskymbgyaidhubhnt/auth/providers) → **Authentication** → **Providers** → **Google**.
2. Enable Google, pega **Client ID** y **Client Secret**.
3. **Authentication** → **URL configuration**:
   - **Site URL:** `https://radarinversion.com`
   - **Redirect URLs** (añadir todas las que uses):

```text
http://localhost:3000/**
https://radarinversion.com/**
https://www.radarinversion.com/**
```

Guardar.

### 1.5 Comprobar

1. En local: `pnpm dev` → `/iniciar-sesion` → **Continuar con Google**.
2. En prod: [https://radarinversion.com/iniciar-sesion](https://radarinversion.com/iniciar-sesion).

Si falla:

| Síntoma | Revisar |
|--------|---------|
| `redirect_uri_mismatch` | Redirect URI en Google = exactamente `…supabase.co/auth/v1/callback` |
| `provider is not enabled` | Google activado en Supabase |
| Vuelve a login sin sesión | Redirect URLs en Supabase incluyen `radarinversion.com/**` |

En Vercel no hace falta secret extra para Google OAuth (todo va por Supabase). Asegúrate de `NEXT_PUBLIC_SITE_URL=https://radarinversion.com`.

Para ocultar el botón: `NEXT_PUBLIC_GOOGLE_AUTH=0` en env.

---

## 2. Google Search Console (aparecer en Google)

1. [Google Search Console](https://search.google.com/search-console).
2. **Añadir propiedad** → **Prefijo de URL** → `https://radarinversion.com` (o propiedad de dominio `radarinversion.com` si quieres cubrir www).
3. Verificación recomendada: **registro TXT en DNS** (Namecheap) o **meta tag** en la home (si más adelante añadimos verificación en `layout`).
4. Tras verificar: enviar sitemap `https://radarinversion.com/sitemap.xml` (ya existe en la app).

---

## 3. Google Analytics (opcional)

Si más adelante quieres Analytics 4, crear propiedad en [Google Analytics](https://analytics.google.com/) para `radarinversion.com` y añadir `NEXT_PUBLIC_GA_MEASUREMENT_ID` (implementación en código pendiente si no está).

---

## 4. Gemini (IA del anuncio)

Ver **`docs/IA-GEMINI.md`**: API key en `GEMINI_API_KEY` (Vercel producción ya suele tenerla).

---

## Checklist rápido

- [ ] Proyecto en Google Cloud creado
- [ ] OAuth consent screen + dominios autorizados
- [ ] Cliente Web con origins + redirect Supabase
- [ ] Google provider activado en Supabase
- [ ] Site URL y redirect URLs en Supabase
- [ ] Prueba login en prod
- [ ] (Opcional) Search Console + sitemap