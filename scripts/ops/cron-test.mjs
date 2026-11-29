import { readFileSync } from "node:fs";
const v = readFileSync(".cron.out", "utf8").trim();
console.log("chars", v.length);
const r1 = await fetch("https://radarinversion.com/api/cron/alerts?freq=daily", {
  headers: { authorization: `Bearer ${v}` },
});
const t1 = await r1.text();
console.log("alerts", r1.status, t1.slice(0, 300));
if (t1.includes("alert tables missing")) console.log(">>> diagnóstico: la ruta NO ve las tablas de alertas");
const r2 = await fetch("https://radarinversion.com/api/cron/platform-keepalive", {
  headers: { authorization: `Bearer ${v}` },
});
console.log("keepalive", r2.status, (await r2.text()).slice(0, 200));
