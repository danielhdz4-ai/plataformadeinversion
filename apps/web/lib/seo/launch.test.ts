import { afterEach, describe, expect, it } from "vitest";
import { isHomeVerifiedShowcaseEnabled, isSeoLaunchEnabled, seoLandingRobots } from "./launch";

describe("launch flags", () => {
  const saved = { ...process.env };

  afterEach(() => {
    process.env = { ...saved };
  });

  it("SEO_LAUNCH on explícito", () => {
    process.env.SEO_LAUNCH = "on";
    process.env.VERCEL_ENV = "preview";
    expect(isSeoLaunchEnabled()).toBe(true);
  });

  it("HOME_VERIFIED off explícito", () => {
    process.env.HOME_VERIFIED = "off";
    process.env.VERCEL_ENV = "production";
    expect(isHomeVerifiedShowcaseEnabled()).toBe(false);
  });

  it("landings SEO indexables aunque SEO_LAUNCH off", () => {
    process.env.SEO_LAUNCH = "off";
    expect(seoLandingRobots()).toEqual({ noindex: false, follow: true });
  });
});