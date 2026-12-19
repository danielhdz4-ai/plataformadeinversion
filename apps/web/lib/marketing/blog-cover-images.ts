/** Carátulas únicas (assets en /public/marketing/blog). */
export const BLOG_COVER_BY_SLUG: Record<string, string> = {
  "que-es-el-roi-inmobiliario": "/marketing/blog/pexels-fotografiagmazg-9826456.jpg",
  "rentabilidad-bruta-vs-neta": "/marketing/blog/pexels-fotografiagmazg-10043102.jpg",
  "cash-flow-inmobiliario": "/marketing/blog/pexels-berdant-14846410.jpg",
  "itp-por-comunidad-autonoma": "/marketing/blog/pexels-jan-van-der-wolf-11680885-19166857.jpg",
  "valoracion-notarial-vs-tasacion": "/marketing/blog/pexels-joaquin-carfagna-3131171-17274301.jpg",
  "checklist-antes-de-comprar": "/marketing/blog/pexels-shox-31656145.jpg",
  "comprar-piso-de-banco": "/marketing/blog/pexels-kimsanxw-46102905-17550172.jpg",
  "alquiler-por-habitaciones": "/marketing/blog/pexels-aerodronmx-33804931.jpg",
  "hipoteca-para-invertir": "/marketing/blog/pexels-duartefotografia-17919672.jpg",
  "comprar-piso-ocupado": "/marketing/blog/pexels-ciypho-12128818.jpg",
  "tasacion-judicial-subasta": "/marketing/blog/pexels-eliezer-fernandes-515183518-17861146.jpg",
  "subastas-no-judiciales": "/marketing/blog/pexels-brayan-ramirez-1648892253-37024422.jpg",
  "que-es-radar-inversion": "/marketing/blog/pexels-francesco-ungaro-15798781.jpg",
  "como-conseguir-buenas-inversiones-inmobiliarias": "/marketing/blog/pexels-jakub-pabis-147246622-20074182.jpg",
};

/** Imágenes intercaladas en artículos (sin repetir carátula del mismo slug). */
export const BLOG_INLINE_BY_SLUG: Partial<Record<string, string>> = {
  "que-es-el-roi-inmobiliario": "/marketing/blog/pexels-francesco-ungaro-15798781.jpg",
  "rentabilidad-bruta-vs-neta": "/marketing/blog/pexels-francesco-ungaro-15798784.jpg",
  "cash-flow-inmobiliario": "/marketing/blog/pexels-jakub-pabis-147246622-20074182.jpg",
  "itp-por-comunidad-autonoma": "/marketing/blog/village-landscape.jpg",
  "valoracion-notarial-vs-tasacion": "/marketing/blog/businesspeople-shaking-hands-workplace.jpg",
  "checklist-antes-de-comprar": "/marketing/blog/close-up-people-working-office.jpg",
  "comprar-piso-de-banco": "/marketing/blog/pexels-jorge-alvarado-gutierrez-180448202-11201060.jpg",
  "alquiler-por-habitaciones": "/marketing/blog/pexels-mert-ocak-1182809874-35639869.jpg",
  "hipoteca-para-invertir": "/marketing/blog/pexels-phatvo76-13261149.jpg",
  "comprar-piso-ocupado": "/marketing/blog/pexels-aysegul-aytoren-46790226-17634487.jpg",
  "tasacion-judicial-subasta": "/marketing/blog/pexels-jan-van-der-wolf-11680885-20170984.jpg",
};

export function coverImageForSlug(slug: string): string | undefined {
  return BLOG_COVER_BY_SLUG[slug];
}