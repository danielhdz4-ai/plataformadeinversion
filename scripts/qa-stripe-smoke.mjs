/**
 * Stripe E2E humo en producción (sin cobrar): Checkout + webhook.
 * node scripts/qa-stripe-smoke.mjs
 */
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* text */
  }
  return { status: res.status, json, text: text.slice(0, 400) };
}

const fails = [];

const empty = await post("/api/stripe/checkout", {});
if (empty.status !== 400) fails.push(`checkout body vacío → HTTP ${empty.status} (esperado 400)`);

const badPlan = await post("/api/stripe/checkout", { plan: "free" });
if (badPlan.status !== 400) fails.push(`checkout plan free → HTTP ${badPlan.status} (esperado 400)`);

const needAuth = await post("/api/stripe/checkout", { plan: "starter" });
if (needAuth.status !== 401) {
  fails.push(`checkout starter sin sesión → HTTP ${needAuth.status} (esperado 401)`);
}

const wh = await post("/api/stripe/webhook", {});
if (wh.status !== 400 && wh.status !== 401) {
  fails.push(`webhook sin firma → HTTP ${wh.status} (esperado 400)`);
} else if (wh.json?.error && !/firma|signature/i.test(String(wh.json.error))) {
  fails.push(`webhook sin firma mensaje inesperado: ${wh.text}`);
}

if (fails.length) {
  console.error("qa-stripe-smoke: FAIL");
  for (const f of fails) console.error(" -", f);
  process.exit(1);
}
console.log("qa-stripe-smoke: PASS", BASE);