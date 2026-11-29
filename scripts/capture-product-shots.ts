/**
 * Capturas de producto para la web pública.
 *
 * Abre la plataforma (/app) con datos reales —modo acceso libre o cuenta de
 * pruebas— y guarda cada pantalla enmarcada en un mockup sobrio (marco negro
 * fino, esquinas de 8 px, sombra neutra) en apps/web/public/img/producto/.
 *
 * Uso:
 *   pnpm capture:shots
 *
 * Variables:
 *   SHOTS_BASE_URL   Base de la plataforma (por defecto http://localhost:3000).
 *   SHOTS_OUT        Carpeta de salida (por defecto apps/web/public/img/producto).
 *   SHOTS_ONLY       Lista separada por comas con los ids a capturar.
 *   SHOTS_EMAIL / SHOTS_PASSWORD  Cuenta de pruebas si la plataforma pide login.
 *
 * Requiere haber arrancado la plataforma con datos (`pnpm dev` con .env.local)
 * y, en local, NEXT_PUBLIC_OPEN_ACCESS=1 o una cuenta de pruebas.
 */
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "apps/web/package.json"));
const sharp = require("sharp") as typeof import("sharp");

const BASE = (process.env.SHOTS_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OUT = process.env.SHOTS_OUT ?? path.join(root, "apps/web/public/img/producto");
const ONLY = process.env.SHOTS_ONLY?.split(",").map((s) => s.trim()).filter(Boolean);

const VIEWPORT = { width: 1440, height: 900 };
const FRAME = 6;
const RADIUS = 8;

type Shot = {
  id: string;
  path: string;
  /** Selector que debe existir antes de capturar (datos cargados). */
  waitFor?: string;
  /** Acciones previas a la captura (abrir ficha, cambiar pestaña…). */
  prepare?: (page: Page) => Promise<void>;
  /** Recorte opcional en píxeles de viewport. */
  clip?: { x: number; y: number; width: number; height: number };
};

const SHOTS: Shot[] = [
  { id: "escaparate", path: "/app/oportunidades", waitFor: "article, [data-opportunity-card]" },
  { id: "radar-pins", path: "/app/scan", waitFor: "canvas.maplibregl-canvas" },
  {
    id: "ficha-score",
    path: "/app/oportunidades",
    waitFor: "article, [data-opportunity-card]",
    prepare: async (page) => {
      await page.locator("article, [data-opportunity-card]").first().click();
      await page.waitForSelector("[role=dialog], aside", { timeout: 15_000 });
    },
  },
  { id: "calculadora", path: "/app/calculator" },
  { id: "alertas", path: "/app/alertas" },
  { id: "habitaciones", path: "/app/oportunidades?modo=habitaciones" },
];

async function login(page: Page) {
  const email = process.env.SHOTS_EMAIL;
  const password = process.env.SHOTS_PASSWORD;
  if (!email || !password) return;
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/app/, { timeout: 30_000 });
}

async function frame(png: Buffer): Promise<Buffer> {
  const meta = await sharp(png).metadata();
  const w = (meta.width ?? VIEWPORT.width) + FRAME * 2;
  const h = (meta.height ?? VIEWPORT.height) + FRAME * 2;
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${RADIUS}" fill="#fff"/></svg>`
  );
  const innerMask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${meta.height}"><rect width="${meta.width}" height="${meta.height}" rx="${RADIUS - 2}" fill="#fff"/></svg>`
  );
  const rounded = await sharp(png)
    .composite([{ input: innerMask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const pad = 36;
  const shadow = await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.35 } },
  })
    .composite([{ input: mask, blend: "dest-in" }])
    .blur(14)
    .png()
    .toBuffer();
  const body = await sharp({
    create: { width: w, height: h, channels: 4, background: "#0A0A0A" },
  })
    .composite([
      { input: rounded, left: FRAME, top: FRAME },
      { input: mask, blend: "dest-in" },
    ])
    .png()
    .toBuffer();
  return sharp({
    create: { width: w + pad * 2, height: h + pad * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      { input: shadow, left: pad, top: pad + 10 },
      { input: body, left: pad, top: pad },
    ])
    .png()
    .toBuffer();
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  const page = await context.newPage();
  await login(page);

  for (const shot of SHOTS) {
    if (ONLY && !ONLY.includes(shot.id)) continue;
    try {
      await page.goto(`${BASE}${shot.path}`, { waitUntil: "networkidle", timeout: 45_000 });
      if (new URL(page.url()).pathname.startsWith("/login")) {
        throw new Error("La plataforma pide login: usa NEXT_PUBLIC_OPEN_ACCESS=1 o SHOTS_EMAIL/SHOTS_PASSWORD");
      }
      if (shot.waitFor) await page.waitForSelector(shot.waitFor, { timeout: 20_000 });
      await shot.prepare?.(page);
      await page.waitForTimeout(800);
      const raw = await page.screenshot({ type: "png", clip: shot.clip });
      const framed = await frame(raw);
      await sharp(framed)
        .webp({ quality: 82 })
        .toFile(path.join(OUT, `${shot.id}.webp`));
      console.log(`ok   ${shot.id}`);
    } catch (err) {
      console.warn(`fallo ${shot.id}:`, err);
      process.exitCode = 1;
    }
  }
  await browser.close();
}

await main();
