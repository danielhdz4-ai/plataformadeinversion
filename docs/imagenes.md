# Imágenes y marca

Registro de las imágenes de ambiente y de marca de la web pública. El código las consume desde `apps/web/lib/images.ts` (componente `ImageSlot`); los originales viven en `imagenes/` y **no se despliegan**: solo se sirven las versiones optimizadas de `apps/web/public/img/`.

## Pipeline

```bash
pnpm --filter @pi/web images:optimize   # AVIF + WebP (máx. 2400 px, calidad ~72), blurDataURL y dimensiones
pnpm --filter @pi/web brand:generate    # PNG de marca, favicon, apple-icon y OG base desde public/brand/*.svg
pnpm capture:shots                      # capturas de producto (requiere plataforma con datos)
```

- Salida: `apps/web/public/img/<id>.webp|avif` y `apps/web/lib/images.generated.json` (dimensiones + `blurDataURL`).
- Grading común: saturación al 85 %, sin filtros de color.
- Para añadir una imagen: copiarla a `imagenes/`, añadir su entrada en `SOURCES` de `apps/web/scripts/optimize-images.mjs` y su `alt`/`objectPosition` en `lib/images.ts`.
- Solo la imagen del hero lleva `priority`.
- Licencia de las fotos de Pexels: [Pexels License](https://www.pexels.com/license/) (uso comercial permitido, atribución no obligatoria; se conserva el crédito aquí).

## Inventario

| Id | Archivo original | Autor | Origen / licencia | Dimensiones (optimizada) | Encuadres | Uso previsto | Tratamiento |
|---|---|---|---|---|---|---|---|
| `fachada-beige` | `pexels-berdant-14846410.jpg` | berdant | Pexels · Pexels License | 2400×3200 | vertical 4:5, banda 21:9 | Landings de provincia, tarjetas de guías | Saturación 85 %; foto natural con borde hairline en secciones marfil |
| `interior-claro` | `pexels-fotografiagmazg-9826456.jpg` | fotografiagmazg | Pexels · Pexels License | 2400×1600 | 16:9, 4:5 | Cómo funciona (paso 3), servicios (habitaciones), calculadora; **respaldo de tarjetas sin foto** | Saturación 85 % |
| `interior-calido` | `pexels-fotografiagmazg-10043102.jpg` | fotografiagmazg | Pexels · Pexels License | 2400×1600 | 3:4, 16:9 | Registro/acceso (oscurecida), CTA, planes, guías; **respaldo de tarjetas sin foto** | Saturación 85 %; overlay negro en acceso |
| `skyline-tejados` | `pexels-jan-van-der-wolf-11680885-19166857.jpg` | jan-van-der-wolf | Pexels · Pexels License | 2400×1600 | 21:9 | CTA final (overlay negro 60 %), Mercado, Sobre nosotros | Saturación 85 %; overlay 40–60 % + degradado inferior |
| `bloques-arbolado` | `pexels-joaquin-carfagna-3131171-17274301.jpg` | joaquin-carfagna | Pexels · Pexels License | 2400×1600 | 16:9 | Oportunidades, rentabilidad por municipio, landings de provincia | Saturación 85 % |
| `torre-oscura` | `pexels-kimsanxw-46102905-17550172.jpg` | kimsanxw | Pexels · Pexels License | 2400×4264 | vertical 3:4 | Fondo del hero (oscurecida al 55 % + textura de puntos) | Saturación 85 %; overlay 55 % |
| `edificio-moderno` | `pexels-shox-31656145.jpg` | shox | Pexels · Pexels License | 2400×3600 | 4:5 | Precios (banda lateral), herramientas, guías | Saturación 85 % |
| `reunion-1` | `gestor/businesspeople-shaking-hands-workplace.jpg` | sin atribuir en el nombre de archivo | **Por confirmar** (el nombre no corresponde a Pexels) | 2400×1600 | 4:5 | Solo «Quiénes estamos detrás» | Saturación 85 % |
| `reunion-2` | `gestor/close-up-people-working-office.jpg` | sin atribuir en el nombre de archivo | **Por confirmar** | 2400×1602 | 4:5 | «Quiénes estamos detrás» en `/sobre-nosotros` | Saturación 85 % |

La carpeta `imagenes/testimonios/` (si existe) **no se usa**: los testimonios solo salen de `content/testimonials.json` con `verified: true`.

### Captación propietarios (`imagenes/localesnaves/`)

14 originales procesados con los mismos ids que en `lib/images.ts` (`solar-urbano-grua`, `nave-industrial-fachada`, etc.). Detalle de asignación por landing en [`docs/imagenes-vender.md`](imagenes-vender.md).

### Textos `alt`

| Id | `alt` |
|---|---|
| `fachada-beige` | Fachada alta de un bloque de viviendas en tonos beige con balcones y cielo azul |
| `interior-claro` | Piso vacío y luminoso con suelo de madera y grandes ventanales |
| `interior-calido` | Salón cálido con ventanal, suelo de madera y luz natural |
| `skyline-tejados` | Panorámica de tejados de una ciudad al atardecer |
| `bloques-arbolado` | Bloques de viviendas rodeados de arbolado en otoño |
| `torre-oscura` | Torre residencial bajo un cielo oscuro con luz lateral |
| `edificio-moderno` | Edificio residencial moderno con balcones visto desde la calle |
| `reunion-1` | Profesionales cerrando un acuerdo con un apretón de manos en una sala de reuniones |
| `reunion-2` | Dos profesionales se saludan con un apretón de manos |

## Marca (`apps/web/public/brand/`)

La carpeta `imagenes/marca/` **no estaba en el repositorio** cuando se hizo el Bloque 1B, así que los ficheros de marca se han reconstruido a partir de la descripción del brief. Sustituir por los oficiales cuando se aporten (basta con reemplazar los dos SVG y ejecutar `brand:generate`).

| Fichero | Contenido |
|---|---|
| `logo.svg` / `logo.png` | Wordmark en dos líneas: «Radar» en blanco, «Inversión» en lima `#E0FCB9`. Texto vectorizado (Montserrat 800) sin dependencia de fuentes. Pensado para fondo negro. |
| `isotipo.svg` / `isotipo.png` | Círculo de radar con tejado de casa, blanco y lima, fondo transparente. |
| `app/icon.svg` | Favicon: isotipo sobre negro con esquinas redondeadas. |
| `app/apple-icon.png` | `apple-touch-icon` 180×180. |
| `app/opengraph-image.png` | Imagen OG base 1200×630: isotipo + logotipo sobre negro. |

Uso: cabecera = `BrandLockupHorizontal` (isotipo + «Radar Inversión» en Montserrat 700, ya que solo existe el logotipo vertical); pie = `BrandLogoStacked`.

## Imágenes que faltan (recomendadas)

El código funciona sin ellas; al subirlas a `imagenes/` solo hay que registrarlas (ver «Pipeline»).

- Marca oficial: `imagenes/marca/logotipo` e `isotipo` (originales).
- 4–6 fachadas y calles de Madrid, Barcelona, Valencia, Málaga, Sevilla y Bilbao (landings de provincia y guías).
- 3 interiores habitados: cocina, dormitorio, salón.
- 2 vistas costeras.
- 2 detalles de edificios con luz cálida.
- Confirmar autoría y licencia de `reunion-1` y `reunion-2`.
- Capturas de producto en `apps/web/public/img/producto/` (escaparate, radar con pins, ficha con desglose de score, calculadora, alertas, habitaciones): se generan con `pnpm capture:shots` contra la plataforma con datos reales; no se han podido generar en este entorno por no haber base de datos.
