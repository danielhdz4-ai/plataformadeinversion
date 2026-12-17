import { ITP_BY_CCAA } from "@/lib/marketing/itp";

/**
 * Comunidad autónoma (nombre canónico de ITP_BY_CCAA) a partir del código postal
 * español (prefijo de 2 dígitos ≈ provincia INE). Devuelve null si no se reconoce.
 */
const PROVINCE_TO_CCAA: Record<string, string> = {
  "01": "País Vasco", "20": "País Vasco", "48": "País Vasco",
  "02": "Castilla-La Mancha", "13": "Castilla-La Mancha", "16": "Castilla-La Mancha", "19": "Castilla-La Mancha", "45": "Castilla-La Mancha",
  "03": "Comunitat Valenciana", "12": "Comunitat Valenciana", "46": "Comunitat Valenciana",
  "04": "Andalucía", "11": "Andalucía", "14": "Andalucía", "18": "Andalucía", "21": "Andalucía", "23": "Andalucía", "29": "Andalucía", "41": "Andalucía",
  "05": "Castilla y León", "09": "Castilla y León", "24": "Castilla y León", "34": "Castilla y León", "37": "Castilla y León", "42": "Castilla y León", "47": "Castilla y León", "49": "Castilla y León",
  "06": "Extremadura", "10": "Extremadura",
  "07": "Illes Balears",
  "08": "Cataluña", "17": "Cataluña", "25": "Cataluña", "43": "Cataluña",
  "15": "Galicia", "27": "Galicia", "32": "Galicia", "36": "Galicia",
  "22": "Aragón", "44": "Aragón", "50": "Aragón",
  "26": "La Rioja",
  "28": "Comunidad de Madrid",
  "30": "Región de Murcia",
  "31": "Comunidad Foral de Navarra",
  "33": "Principado de Asturias",
  "35": "Canarias", "38": "Canarias",
  "39": "Cantabria",
  "51": "Ceuta",
  "52": "Melilla",
};

const CANONICAL = new Set(ITP_BY_CCAA.map((r) => r.ccaa));

export function ccaaFromPostalCode(postal: string | null | undefined): string | null {
  if (!postal) return null;
  const p = String(postal).replace(/\D/g, "").slice(0, 2).padStart(2, "0");
  const ccaa = PROVINCE_TO_CCAA[p];
  return ccaa && CANONICAL.has(ccaa) ? ccaa : null;
}
