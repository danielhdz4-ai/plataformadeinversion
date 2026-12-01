import { describe, expect, it } from "vitest";

/** Metadatos de captación propietarios — mantener alineado con content/vender.ts */
const PAGES = [
  {
    title: "Vender inmueble a inversores en Barcelona | Radar Inversión",
    description:
      "Solares, locales, naves y viviendas difíciles de vender en Barcelona. Presentación confidencial a inversores patrimoniales. Sin publicar sin permiso.",
  },
  {
    title: "Vender inmueble en Barcelona a inversores | Radar Inversión",
    description:
      "Captación confidencial en Barcelona y área metropolitana. Solares, locales, naves y viviendas presentados a inversores patrimoniales con ficha ciega.",
  },
  {
    title: "Vender solar en Barcelona | Radar Inversión",
    description:
      "Solar urbano o en desarrollo en Barcelona y área metropolitana. Presentación confidencial a inversores patrimoniales. Valoración orientativa.",
  },
  {
    title: "Vender local comercial en Barcelona | Radar Inversión",
    description:
      "Locales comerciales y hostelería en Barcelona. Presentación discreta a inversores patrimoniales. Sin publicar sin tu autorización.",
  },
  {
    title: "Vender nave industrial en Barcelona | Radar Inversión",
    description:
      "Naves y locales logísticos en polígonos del área de Barcelona. Captación confidencial para inversores patrimoniales. Valoración orientativa.",
  },
  {
    title: "Vender piso a reformar en Barcelona | Radar Inversión",
    description:
      "Viviendas a reformar en Barcelona para inversores patrimoniales. Sin anuncios públicos sin permiso. Valoración orientativa, no tasación.",
  },
  {
    title: "Vender piso alquilado con inquilino | Radar Inversión",
    description:
      "Vivienda alquilada en Barcelona: venta a inversores patrimoniales que buscan renta. Confidencial. Valoración orientativa, no vinculante.",
  },
  {
    title: "Vender edificio en Barcelona | Radar Inversión",
    description:
      "Edificios residenciales o mixtos en Barcelona para inversores patrimoniales. Proceso confidencial con ficha ciega. Valoración orientativa.",
  },
];

describe("SEO vender", () => {
  for (const p of PAGES) {
    it(`title ≤ 60: ${p.title.slice(0, 32)}…`, () => {
      expect(p.title.length).toBeLessThanOrEqual(60);
    });
    it(`description ≤ 155: ${p.title.slice(0, 24)}…`, () => {
      expect(p.description.length).toBeLessThanOrEqual(155);
    });
  }
});