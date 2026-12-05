import { describe, expect, it } from "vitest";
import { isHomeVerifiedShowcaseEnabled, isSeoLaunchEnabled } from "./launch";

describe("launch flags pre-lanzamiento", () => {
  it("SEO_LAUNCH off por defecto sin env", () => {
    const prev = process.env.SEO_LAUNCH;
    delete process.env.SEO_LAUNCH;
    delete process.env.NEXT_PUBLIC_SEO_LAUNCH;
    expect(isSeoLaunchEnabled()).toBe(false);
    if (prev !== undefined) process.env.SEO_LAUNCH = prev;
  });

  it("HOME_VERIFIED off por defecto sin env", () => {
    const prev = process.env.HOME_VERIFIED;
    delete process.env.HOME_VERIFIED;
    delete process.env.NEXT_PUBLIC_HOME_VERIFIED;
    expect(isHomeVerifiedShowcaseEnabled()).toBe(false);
    if (prev !== undefined) process.env.HOME_VERIFIED = prev;
  });
});