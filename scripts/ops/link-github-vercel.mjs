import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const REPO = "danielhdz4-ai/plataformadeinversion";
const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;

const env = {};
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const l of readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = /^([A-Z0-9_]+)=(.*)$/.exec(l.trim());
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^"|"$/g, "");
    }
  } catch {}
}

const secrets = {
  VERCEL_TOKEN: token,
  VERCEL_ORG_ID: "team_yN8gR7wkkLDI7h8dXU4M3kQc",
  VERCEL_PROJECT_ID: "prj_xdHuDyoe3twsVCjnKozSdal5D9KK",
  NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
};

for (const [name, value] of Object.entries(secrets)) {
  if (!value) {
    console.warn("falta", name);
    continue;
  }
  execSync(`gh secret set ${name} -R ${REPO}`, { input: value, stdio: ["pipe", "ignore", "inherit"] });
  console.log("ok", name);
}

// Conectar el repo de GitHub al proyecto de Vercel (root apps/web, como estaba).
const res = await fetch("https://api.vercel.com/v9/projects/prj_xdHuDyoe3twsVCjnKozSdal5D9KK?teamId=team_yN8gR7wkkLDI7h8dXU4M3kQc", {
  method: "PATCH",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({
    link: { type: "github", org: "danielhdz4-ai", repo: "plataformadeinversion" },
    rootDirectory: "apps/web",
    buildCommand: "cd ../.. && pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build",
    installCommand: "cd ../.. && pnpm install",
    framework: "nextjs",
  }),
});
console.log("link git:", res.status, (await res.text()).slice(0, 300));
