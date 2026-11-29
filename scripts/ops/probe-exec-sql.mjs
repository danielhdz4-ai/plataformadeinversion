import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync("apps/web/.env.local","utf8").split(/\r?\n/).filter(l=>l.includes("=")&&!l.trim().startsWith("#")).map(l=>{const i=l.indexOf("=");return [l.slice(0,i).trim(),l.slice(i+1).trim()]}));
const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const r = await fetch(url + "/rest/v1/rpc/exec_sql", { method: "POST", headers: H, body: JSON.stringify({ query: "select 1 as ok" }) });
console.log("exec_sql", r.status, (await r.text()).slice(0, 120));
const p = await fetch(url + "/rest/v1/rpc/exec", { method: "POST", headers: H, body: JSON.stringify({ sql: "select 1" }) });
console.log("exec", p.status, (await p.text()).slice(0, 120));
