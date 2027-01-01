import assert from "node:assert/strict";
import test from "node:test";
import { parseMivauVdp003 } from "./parse-official-csv.mjs";

test("parseMivauVdp003 guarda volumen en millones de €", () => {
  const csv = [
    "ANIO;TRIMESTRE;COD_PROV;NOM_PROV;REGIMEN_VIVIENDA;TIPO_TRANSACCION;NUM_TRANSACCIONES;IMPORTE_TRANSACCIONES_EUR",
    "2024;3;28;Madrid;Libre;Total;1397;466206900",
  ].join("\n");
  const rows = parseMivauVdp003(csv);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].geo_code, "28");
  assert.equal(rows[0].metrics.transactions, 1397);
  assert.ok(Math.abs(rows[0].metrics.transaction_value_eur_m - 466.2069) < 0.01);
});