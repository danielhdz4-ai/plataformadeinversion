import assert from "node:assert/strict";
import test from "node:test";
import { parseIneTabular } from "./parse-official-csv.mjs";

test("parseIneTabular provincia y nacional", () => {
  const csv = [
    "Tabla ficticia INE",
    "Total Nacional;2024M01;102.5",
    "01;Álava;2024M01;98.2",
    "28;Madrid;2024M02;105.1",
    "28;Madrid;2024M03;106.0",
  ].join("\n");
  const { national, provinces } = parseIneTabular(csv, "rent_index_yoy_pct");
  assert.ok(national);
  assert.equal(national.metrics.rent_index_yoy_pct, 102.5);
  assert.equal(provinces.length, 2);
  const mad = provinces.find((p) => p.geo_code === "28");
  assert.equal(mad?.metrics.rent_index_yoy_pct, 106);
});