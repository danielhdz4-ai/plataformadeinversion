import { Inter, Montserrat } from "next/font/google";

/** Variable font: una sola petición a Google Fonts (evita fallos en build de Vercel con varios pesos). */
export const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
  adjustFontFallback: true,
});

export const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const fontVariables = `${montserrat.variable} ${inter.variable}`;
