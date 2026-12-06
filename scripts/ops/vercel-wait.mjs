import { addVercelAuth } from "./vercel-auth.mjs";

const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const id = process.argv[2];
if (!id) {
  console.error("Uso: vercel-wait.mjs <deploymentId>");
  process.exit(1);
}

const h = {};
addVercelAuth(h);

let last = "";
for (let i = 0; i < 96; i++) {
  const j = await (
    await fetch(`https://api.vercel.com/v13/deployments/${id}?teamId=${team}`, { headers: h })
  ).json();
  const state = j.readyState ?? j.error?.code ?? "?";
  if (state !== last) {
    console.log(new Date().toISOString().slice(11, 19), state);
    last = state;
  }
  if (state === "READY" || state === "ERROR" || state === "CANCELED") {
    console.log("url:", j.url);
    if (j.errorMessage) console.log("error:", j.errorMessage);
    process.exit(state === "READY" ? 0 : 1);
  }
  await new Promise((r) => setTimeout(r, 5000));
}
console.error("timeout esperando deployment");
process.exit(1);