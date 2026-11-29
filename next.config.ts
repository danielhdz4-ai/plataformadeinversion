import type { NextConfig } from "next";
import base from "./apps/web/next.config";

// Vercel construye desde la raíz del repo (Root Directory = raíz) para que
// `next` resuelva desde el workspace pnpm. Reexporta la config de apps/web y
// declara la raíz del monorepo para turbopack y output file tracing.
const nextConfig: NextConfig = {
  ...base,
  turbopack: {
    ...(base.turbopack ?? {}),
    root: ".",
  },
  outputFileTracingRoot: ".",
};

export default nextConfig;
