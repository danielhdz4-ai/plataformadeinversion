import { describe, expect, it } from "vitest";
import { extractPostalFromQuery } from "@/lib/map/geocode-spain";

describe("extractPostalFromQuery", () => {
  it("acepta CP de 5 dígitos", () => {
    expect(extractPostalFromQuery("28012")).toEqual({ postal: "28012", rest: "" });
  });

  it("no convierte 2801 en 02801", () => {
    expect(extractPostalFromQuery("2801")).toBeNull();
  });

  it("permite Barcelona sin cero inicial", () => {
    expect(extractPostalFromQuery("8019")).toEqual({ postal: "08019", rest: "" });
  });
});