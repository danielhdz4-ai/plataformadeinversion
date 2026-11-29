# Imágenes — landings /vender

| Slot | Página | Ratio | Estado | Imagen actual |
|------|--------|-------|--------|---------------|
| Hero hub | `/vender`, `/vender/barcelona` | 21:9 | existente | `skyline-tejados` |
| Hero solares | `/vender/solares` | 21:9 | provisional | `skyline-tejados` + pictograma |
| Hero locales | `/vender/locales-comerciales` | 21:9 | existente | `fachada-beige` |
| Hero naves | `/vender/naves-industriales` | 21:9 | provisional | `torre-oscura` |
| Hero reforma | `/vender/pisos-a-reformar` | 21:9 | existente | `interior-claro` |
| Hero inquilinos | `/vender/pisos-con-inquilinos` | 21:9 | existente | `interior-calido` |
| Hero edificios | `/vender/edificios` | 21:9 | existente | `bloques-arbolado` |
| Cierre | proceso | 4:3 | existente | `reunion-1` |

**Pendiente:** carpeta local `imagenes/localesnaves/` (14 fotos Pexels del brief del propietario) y pipeline `ImageSlot` — no presentes en el repo del agente. Registrar en `lib/images.ts` cuando se optimicen a `public/img/vender/*`.

**Pictogramas:** `components/vender/AssetPictogram.tsx` (SVG monoline, detalle lima).

**Pisos con inquilinos:** completar `imagenes/vender/inquilinos/` cuando haya foto propia; mientras `interior-calido` + pictograma.