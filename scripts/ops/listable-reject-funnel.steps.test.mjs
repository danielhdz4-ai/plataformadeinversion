import assert from "node:assert/strict";
import test from "node:test";

/** Pasos impresos por listable-reject-funnel.mjs (debe coincidir con showcase_listable_funnel RPC). */
function funnelSteps(f) {
  return [
    ["Listables activos venta (is_listable)", f.listables],
    ["Precio 25–600 k€", f.after_price],
    ["m² ≥ 30", f.after_sqm],
    ["Thumbnail real", f.after_thumb],
    ["Renta ≥ 150 €/mes", f.after_rent],
    ["Scrapeado ≤ 120 días", f.after_age],
    ["Residencial + portal válido", f.after_res_kind],
    ["G2 verificado (A/B, v2-shadow, desc. verificado, sin needs_review)", f.after_g2_verified],
    ["Score ≥ 60", f.after_score60],
    ["ROI real (≠ techo 7,8 %)", f.after_roi_real],
  ];
}

test("embudo: cada paso filtra monótonamente", () => {
  const f = {
    listables: 1505,
    after_price: 1480,
    after_sqm: 1450,
    after_thumb: 1400,
    after_rent: 1350,
    after_age: 1200,
    after_res_kind: 1180,
    after_g2_verified: 650,
    after_score60: 520,
    after_roi_real: 480,
  };
  const steps = funnelSteps(f);
  let prev = null;
  for (const [, n] of steps) {
    if (prev != null) assert.ok(n <= prev);
    prev = n;
  }
});