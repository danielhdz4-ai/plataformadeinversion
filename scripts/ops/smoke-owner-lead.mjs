/**
 * Smoke de captación /vender: inserta lead de prueba (marca smoke en descripción).
 * Uso: node scripts/ops/smoke-owner-lead.mjs [baseUrl]
 */
const BASE = (process.argv[2] ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").replace(
  /\/$/,
  ""
);

const body = {
  assetType: "pisos-a-reformar",
  municipality: "Smoke test — Radar",
  postalCode: "28001",
  surfaceM2: 75,
  occupancy: "ocupado",
  name: "Smoke Bot",
  email: `smoke+${Date.now()}@radarinversion.com`,
  phone: "+34600000000",
  description: "[SMOKE] Prueba automatizada captación propietarios — ignorar.",
  consentPrivacy: true,
  consentTeaser: false,
  sourcePage: "/vender",
  website: "",
};

const res = await fetch(`${BASE}/api/leads/owner`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const text = await res.text();
let json;
try {
  json = JSON.parse(text);
} catch {
  json = { raw: text.slice(0, 400) };
}
console.log(JSON.stringify({ ok: res.ok, status: res.status, body: json }));
process.exit(res.ok ? 0 : 1);