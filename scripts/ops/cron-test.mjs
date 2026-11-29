import { readFileSync } from "node:fs";
const v = readFileSync(".cron.out", "utf8").trim();
const res = await fetch("https://radarinversion.com/api/cron/alerts?freq=daily", {
  headers: { authorization: `Bearer ${v}` },
});
const body = await res.text();
const echo = /unauthorized.*?(\{[\s\S]*"cronLen"[\s\S]*\})\s*$/m.exec(body);
console.log(res.status, body.slice(0, 200), echo ? echo[1] : "");
// Variante de diagnóstico: devolver longitud esperada solo mientras probamos.
const res2 = await fetch(`https://radarinversion.com/api/cron/alerts?freq=daily&secret=${encodeURIComponent(v)}&debug=1`);
console.log("via query:", res2.status, (await res2.text()).slice(0, 200));
