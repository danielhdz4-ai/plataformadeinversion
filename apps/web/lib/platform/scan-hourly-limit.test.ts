import { describe, expect, it } from "vitest";
import { scanHourlyCreateLimit } from "./scan-hourly-limit";

describe("scanHourlyCreateLimit", () => {
  it("usa default 8 sin env", () => {
    const prev = process.env.SCAN_HOURLY_CREATE_LIMIT;
    delete process.env.SCAN_HOURLY_CREATE_LIMIT;
    expect(scanHourlyCreateLimit()).toBe(8);
    if (prev !== undefined) process.env.SCAN_HOURLY_CREATE_LIMIT = prev;
  });

  it("respeta env numérico", () => {
    const prev = process.env.SCAN_HOURLY_CREATE_LIMIT;
    process.env.SCAN_HOURLY_CREATE_LIMIT = "3";
    expect(scanHourlyCreateLimit()).toBe(3);
    if (prev !== undefined) process.env.SCAN_HOURLY_CREATE_LIMIT = prev;
    else delete process.env.SCAN_HOURLY_CREATE_LIMIT;
  });
});