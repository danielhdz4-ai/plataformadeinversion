import assert from "node:assert/strict";
import test from "node:test";
import { parseIneIrav72975, parseIneVte39364 } from "./parse-official-csv.mjs";

test("parseIneIrav72975 — variación anual nacional", () => {
  const csv = [
    "Tipo de dato\tPeriodo\tTotal",
    "Variación anual\t2026M10\t2,57",
    "Variación anual\t2026M11\t2,32",
  ].join("\n");
  const { national, provinces } = parseIneIrav72975(csv);
  assert.equal(provinces.length, 0);
  assert.equal(national.period, "2026M11");
  assert.ok(Math.abs(national.metrics.rent_index_yoy_pct - 2.32) < 0.01);
});

test("parseIneVte39364 — YoY viviendas turísticas por provincia", () => {
  const csv = [
    "Total Nacional\tCCAA\tProvincias\tViviendas y plazas\tPeriodo\tTotal",
    "Total Nacional\t13 Madrid\t28 Madrid\tViviendas turísticas\t2025M05\t1000",
    "Total Nacional\t13 Madrid\t28 Madrid\tViviendas turísticas\t2026M05\t1100",
  ].join("\n");
  const { provinces } = parseIneVte39364(csv);
  const mad = provinces.find((p) => p.geo_code === "28");
  assert.ok(mad);
  assert.equal(mad.period, "2026M05");
  assert.ok(Math.abs(mad.metrics.tourist_homes_yoy_pct - 10) < 0.1);
});