/**
 * Genera los derivados raster de la marca a partir de public/brand/*.svg:
 * PNG de logo e isotipo, apple-touch-icon, favicon SVG y la imagen OG base.
 *
 * Uso: pnpm --filter @pi/web brand:generate
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const brand = path.join(here, "../public/brand");
const appDir = path.join(here, "../app");
const INK = "#0A0A0A";

const isotipoSvg = await readFile(path.join(brand, "isotipo.svg"));
const logoSvg = await readFile(path.join(brand, "logo.svg"));

await sharp(isotipoSvg, { density: 600 }).resize(512, 512).png().toFile(path.join(brand, "isotipo.png"));
await sharp(logoSvg, { density: 300 }).resize({ width: 900 }).png().toFile(path.join(brand, "logo.png"));

const logoEmailPng = await sharp(logoSvg, { density: 300 }).resize({ width: 480 }).png().toBuffer();
await sharp(logoEmailPng)
  .extend({ top: 24, bottom: 24, left: 36, right: 36, background: INK })
  .png({ compressionLevel: 9 })
  .toFile(path.join(brand, "logo-email.png"));

const isotipoInner = isotipoSvg
  .toString()
  .replace(/^[\s\S]*?<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "")
  .replace(/<title>[\s\S]*?<\/title>/, "");
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="12" fill="${INK}"/>
  <g transform="translate(6 6) scale(0.8125)">${isotipoInner}</g>
</svg>
`;
await writeFile(path.join(appDir, "icon.svg"), iconSvg);

const iconPng = await sharp(Buffer.from(iconSvg), { density: 600 }).resize(180, 180).png().toBuffer();
await writeFile(path.join(appDir, "apple-icon.png"), iconPng);

const iso = await sharp(isotipoSvg, { density: 600 }).resize(300, 300).png().toBuffer();
const logo = await sharp(logoSvg, { density: 300 }).resize({ width: 520 }).png().toBuffer();
const logoMeta = await sharp(logo).metadata();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: INK } })
  .composite([
    { input: iso, left: 150, top: 165 },
    { input: logo, left: 520, top: Math.round((630 - (logoMeta.height ?? 190)) / 2) },
  ])
  .png({ compressionLevel: 9 })
  .toFile(path.join(appDir, "opengraph-image.png"));
console.log("Marca generada.");
