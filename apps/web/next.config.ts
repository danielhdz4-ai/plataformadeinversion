import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");

const nextConfig: NextConfig = {
  transpilePackages: ["@pi/roi-engine", "@pi/db-types"],
  outputFileTracingRoot: root,
  async redirects() {
    return [{ source: "/login", destination: "/iniciar-sesion", permanent: true }];
  },
  images: {
    // No incluir /api/image-proxy: las fotos de anuncios van con `unoptimized` (cuota Vercel).
    // /img y /brand también se sirven sin reoptimizar (ya están en WebP/AVIF en el repo).
    localPatterns: [{ pathname: "/_next/static/**" }],
  },
  outputFileTracingIncludes: {
    "/api/**/*": [
      "./scripts/**/*",
      "./apps/web/scripts/**/*",
      "./apps/web/lib/scraper-runtime/**/*",
      "./package.json",
      "./apps/web/package.json",
    ],
  },
};

export default nextConfig;
