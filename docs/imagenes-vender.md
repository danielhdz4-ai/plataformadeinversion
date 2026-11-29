# Imágenes — captación `/vender`

Origen: `imagenes/localesnaves/` (14 fotos). Pipeline: `pnpm --filter @pi/web images:optimize` → `public/img/<id>.webp|avif` + entradas en `lib/images.ts`.

| Id optimizado | Original | Página / uso | Estado |
|---------------|----------|--------------|--------|
| `solar-urbano-grua` | jakub-pabis…20074182 | Hero `/vender/solares` | existente |
| `suelo-urbanizacion-atardecer` | eliezer-fernandes…17861146 | Sección solares, fondo inversores | existente |
| `suelo-vista-aerea-viviendas` | jorge-alvarado…11201060 | Solares, `/vender/barcelona` | existente |
| `nave-industrial-fachada` | jan-van-der-wolf…20170984 | Hero naves | existente |
| `nave-estructura-metalica` | phatvo76-13261149 | Sección naves | existente |
| `naves-logisticas-aerea` | aerodronmx-33804931 | Sección naves, inversores | existente |
| `locales-soportal` | brayan-ramirez…37024422 | Hero locales | existente |
| `calle-comercial-peatonal` | mert-ocak…35639869 | Sección locales (recorte, no OG) | existente |
| `local-restauracion-esquina` | village-landscape.jpg | Secundaria hostelería (no hero/OG si hay rótulos) | provisional |
| `piso-a-reformar-obra` | francesco-ungaro-15798784 | Hero reformas | existente |
| `piso-a-reformar-salon` | francesco-ungaro-15798781 | Sección reformas | existente |
| `edificio-ladrillo-balcones` | duartefotografia-17919672 | Hero edificios + inquilinos | existente |
| `edificio-patio-rehabilitar` | ciypho-12128818 | Sección edificios | existente |
| `local-cerrado-bn` | aysegul…17634487 | Sección locales cerrados | existente |

Hub `/vender` y `/vender/barcelona`: hero `skyline-tejados` (registro general). Pisos con inquilinos: sin foto de interior dedicada; `interior-calido` como apoyo + pictograma.

**Licencia:** Pexels License. Créditos en nombres de archivo. Alt genéricos sin afirmar ciudad ni inmuebles reales de la plataforma.

**Pendiente:** sustituir `village-landscape.jpg` por el original del propietario si difiere del repo remoto; carpeta `imagenes/vender/inquilinos/` para foto interior cuando exista.