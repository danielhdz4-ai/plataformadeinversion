import { describe, expect, it } from "vitest";
import { decodePortalText } from "./decode-portal-text";

describe("decodePortalText", () => {
  it("decodifica entidades hex de pisos.com", () => {
    expect(decodePortalText("Avenida de Espa&#xF1;a")).toBe("Avenida de España");
    expect(decodePortalText("Sergio S&#xE1;nchez")).toBe("Sergio Sánchez");
  });
});