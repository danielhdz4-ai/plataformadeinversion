/** Espejo de apps/web/lib/listing/rent-sanity.ts (jobs Node). */

export const PROVINCE_RENT_M2 = {
  "08": 16.5,
  "28": 17.0,
  "46": 11.5,
  "41": 9.4,
  "29": 12.0,
  "48": 12.4,
  "07": 13.6,
  "35": 11.4,
  "38": 12.3,
  "03": 10.6,
  "30": 8.3,
  "50": 8.0,
  "52": 7.2,
  "51": 7.4,
  "14": 7.4,
  "18": 7.6,
  "23": 6.6,
  "02": 6.7,
  "39": 7.6,
  "33": 8.2,
  "15": 8.6,
  "36": 8.4,
  "27": 6.9,
  "24": 7.0,
  "09": 7.5,
  "37": 8.3,
  "47": 7.2,
  "13": 6.4,
  "05": 7.0,
  "21": 6.2,
  "04": 7.1,
  "11": 9.0,
  "10": 6.0,
  "06": 5.7,
  "31": 8.5,
  "01": 10.2,
  "20": 10.8,
  "26": 7.0,
  "22": 7.0,
  "44": 6.6,
};

function provinceRentPerM2(postalCode) {
  if (!postalCode || postalCode.length < 2) return null;
  return PROVINCE_RENT_M2[postalCode.slice(0, 2)] ?? null;
}

const pct = (arr, p) => {
  if (arr.length === 0) return null;
  const s = [...arr].sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))));
  return s[i];
};

/**
 * @param {{ sqm: number | null, postalCode?: string | null, comps: { price: number, sqm?: number | null }[], cpRentM2?: number | null }} input
 */
export function computeSanityRent(input) {
  const { sqm, postalCode, comps } = input;
  const prices = comps.map((c) => c.price).filter((p) => p > 120 && p < 12_000);
  const withSqm = comps.filter((c) => c.sqm != null && c.sqm >= 25 && c.price > 120);
  const perM2 = withSqm
    .map((c) => c.price / Number(c.sqm))
    .filter((v) => v > 1.5 && v < 60);

  if (!sqm || sqm <= 0 || sqm > 600) {
    return { rentMonthly: null, rentPerM2: null, basis: "none", confidence: "low", rangeMonthly: null };
  }

  const cpRef = input.cpRentM2 != null && input.cpRentM2 > 1.5 && input.cpRentM2 < 60 ? input.cpRentM2 : null;
  const provRef = provinceRentPerM2(postalCode);

  let rentPerM2 = null;
  let basis = "none";
  let confidence = "low";

  if (perM2.length >= 3) {
    rentPerM2 = pct(perM2, 50);
    basis = "comparables";
    confidence = perM2.length >= 6 ? "high" : "medium";
    if (provRef != null) {
      const ratio = rentPerM2 / provRef;
      if (ratio > 1.6 || ratio < 0.55) {
        rentPerM2 = provRef;
        basis = "province";
        confidence = "low";
      }
    }
  } else if (cpRef != null) {
    rentPerM2 = cpRef;
    basis = "cp";
    confidence = "medium";
  } else if (provRef != null) {
    rentPerM2 = provRef;
    basis = "province";
    confidence = "low";
  }

  if (rentPerM2 == null) {
    const median = pct(prices, 50);
    return {
      rentMonthly: median != null ? Math.round(median) : null,
      rentPerM2: median != null ? Math.round((median / sqm) * 100) / 100 : null,
      basis: prices.length > 0 ? "comparables" : "none",
      confidence: "low",
      rangeMonthly:
        prices.length >= 3
          ? { low: Math.round(pct(prices, 25)), high: Math.round(pct(prices, 75)) }
          : null,
    };
  }

  let estimate = rentPerM2 * sqm;
  let low = estimate * 0.85;
  let high = estimate * 1.15;

  if (basis === "comparables" && provRef != null) {
    const provEstimate = provRef * sqm;
    estimate = estimate * 0.6 + provEstimate * 0.4;
    low = Math.min(low, provEstimate * 0.85);
    high = Math.max(high, provEstimate * 1.15);
  }

  const p25 = pct(prices, 25);
  const p75 = pct(prices, 75);
  if (p75 != null) high = Math.min(high * 1.25, p75 * 1.2);
  if (p25 != null) low = Math.max(low * 0.8, p25 * 0.75);
  if (low > high) [low, high] = [high, low];
  estimate = Math.min(high, Math.max(low, estimate));

  return {
    rentMonthly: Math.round(estimate),
    rentPerM2: Math.round(rentPerM2 * 100) / 100,
    basis,
    confidence,
    rangeMonthly: { low: Math.round(low), high: Math.round(high) },
  };
}