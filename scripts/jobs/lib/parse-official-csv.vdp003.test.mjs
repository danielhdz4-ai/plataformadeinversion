import assert from "node:assert/strict";
import test from "node:test";
import { parseMivauVdp003 } from "./parse-official-csv.mjs";

test("parseMivauVdp003 guarda volumen en millones de €", () => {
  const csv = [
    "COD_CCAA;NOM_CCAA;COD_PROV;NOM_PROV;TIPO_TRANSACCION;REGIMEN_VIVIENDA;ANIO;TRIMESTRE;NUM_TRANSACCIONES;IMPORTE_TRANSACCIONES_EUR;NIVEL_TERRITORIAL",
    "13;Madrid;28;Madrid;Nueva;Libre;2026;2;1397;466206,9;PROVINCIAL",
  ].join("\n");
  const rows = parseMivauVdp003(csv);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].geo_code, "28");
  assert.equal(rows[0].metrics.transactions, 1397);
  assert.ok(Math.abs(rows[0].metrics.transaction_value_eur_m - 466_206.9) < 0.01);
});