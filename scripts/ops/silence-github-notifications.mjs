import { readFileSync } from "node:fs";

const token = readFileSync(".env.local", "utf8").match(/GH_TOKEN=(.*)/)[1].trim();
const H = { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" };
const api = (p, init = {}) =>
  fetch(`https://api.github.com${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });

// 1) Notificaciones: marcar todas como leídas (deja de avisar de runs antiguos).
const list = await (await api("/notifications?all=false&per_page=100")).json();
console.log("notificaciones sin leer:", list.length);
if (list.length) {
  for (const n of list) {
    await api(`/notifications/threads/${n.id}`, { method: "PATCH" });
  }
  await api("/notifications", { method: "PUT", body: JSON.stringify({ read: true }) });
  console.log("marcadas como leídas");
}

// 2) Workflows: solo se desactivan los de scrape/sync (consumo). CI y Email
//    digest siguen activos pero ya no pueden fallar por pnpm.
const owner = "danielhdz4-ai";
const repo = "plataformadeinversion";
const workflows = await (await api(`/repos/${owner}/${repo}/actions/workflows?per_page=100`)).json();
console.log("workflows:", workflows.total_count);

