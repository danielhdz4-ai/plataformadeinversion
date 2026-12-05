/** Títulos de portales a veces llegan con entidades HTML (pisos.com). */
export function decodePortalText(text: string | null | undefined): string | null {
  if (text == null || text === "") return null;
  let s = String(text);
  s = s.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
    String.fromCodePoint(Number.parseInt(hex, 16))
  );
  s = s.replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
  s = s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
  return s.trim() || null;
}