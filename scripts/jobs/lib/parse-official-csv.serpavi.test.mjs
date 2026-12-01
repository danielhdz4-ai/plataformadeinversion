import assert from "node:assert/strict";
import test from "node:test";
import { parseMivauVdp001Serpavi } from "./parse-official-csv.mjs";

const SAMPLE = `COD_PROVINCIA;PROVINCIA;COD_POSTAL;NOMBRE_MUNICIPIO;ELEMENTO;TIPO_VIVIENDA;TIPO_MEDIDA;AÑO;VALOR
08;Barcelona;08101;Hospitalet de Llobregat, L';SUPERFICIE;COLECTIVA;MEDIANA;2024;56
08;Barcelona;08101;Hospitalet de Llobregat, L';PRECIO;COLECTIVA;MEDIANA;2024;725.8
08;Barcelona;08101;Hospitalet de Llobregat, L';PRECIO;COLECTIVA;PERCENT25;2024;650
08;Barcelona;08101;Hospitalet de Llobregat, L';PRECIO;COLECTIVA;PERCENT75;2024;800
08;Barcelona;08101;Hospitalet de Llobregat, L';SUPERFICIE;COLECTIVA;MEDIANA;2023;54
08;Barcelona;08101;Hospitalet de Llobregat, L';PRECIO;COLECTIVA;MEDIANA;2023;700
`;

test("parseMivauVdp001Serpavi latest year per municipality", () => {
  const rows = parseMivauVdp001Serpavi(SAMPLE);
  assert.equal(rows.length, 1);
  const row = rows[0];
  assert.equal(row.geo_code, "08101");
  assert.equal(row.period, "2024");
  assert.equal(row.metrics.rent_monthly_median_eur, 725.8);
  assert.equal(row.metrics.surface_median_m2, 56);
  assert.equal(row.metrics.rent_m2_month, 12.96);
});