/**
 * Pipeline de imágenes de ambiente y marca.
 * Lee los originales de /imagenes (no se despliegan), genera AVIF + WebP
 * (máx. 2400 px de ancho, calidad ~72, saturación 85 %, calidez neutra)
 * en apps/web/public/img y escribe lib/images.generated.json con
 * dimensiones y blurDataURL.
 *
 * Uso: pnpm --filter @pi/web images:optimize
 */
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(here, "../../..");
const outDir = path.join(here, "../public/img");
const manifestPath = path.join(here, "../lib/images.generated.json");

const SOURCES = [
  { id: "fachada-beige", dir: "interiorespisos", match: "berdant" },
  { id: "interior-claro", dir: "interiorespisos", match: "fotografiagmazg-9826456" },
  { id: "interior-calido", dir: "interiorespisos", match: "fotografiagmazg-10043102" },
  { id: "skyline-tejados", dir: "interiorespisos", match: "jan-van-der-wolf" },
  { id: "bloques-arbolado", dir: "interiorespisos", match: "joaquin-carfagna" },
  { id: "torre-oscura", dir: "interiorespisos", match: "kimsanxw" },
  { id: "edificio-moderno", dir: "interiorespisos", match: "shox" },
  { id: "reunion-1", dir: "gestor", match: "businesspeople-shaking-hands" },
  { id: "reunion-2", dir: "gestor", match: "close-up-people-working" },
];

const MAX_WIDTH = 2400;
const QUALITY = 72;

async function findFile(dir, match) {
  const full = path.join(repoRoot, "imagenes", dir);
  const files = await readdir(full);
  const hit = files.find((f) => f.toLowerCase().includes(match));
  if (!hit) throw new Error(`No se encuentra «${match}» en imagenes/${dir}`);
  return { file: hit, abs: path.join(full, hit) };
}

const grade = (img) => img.modulate({ saturation: 0.85 });

await mkdir(outDir, { recursive: true });
const manifest = {};

for (const src of SOURCES) {
  const { file, abs } = await findFile(src.dir, src.match);
  const base = sharp(abs).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
  const graded = grade(base);
  const buf = await graded.clone().toBuffer();
  const meta = await sharp(buf).metadata();

  await sharp(buf).webp({ quality: QUALITY }).toFile(path.join(outDir, `${src.id}.webp`));
  await sharp(buf).avif({ quality: QUALITY - 22, effort: 4 }).toFile(path.join(outDir, `${src.id}.avif`));

  const blur = await sharp(buf).resize(16).webp({ quality: 40 }).toBuffer();
  manifest[src.id] = {
    original: file,
    width: meta.width,
    height: meta.height,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };
  console.log(`${src.id}: ${meta.width}x${meta.height}`);
}

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
