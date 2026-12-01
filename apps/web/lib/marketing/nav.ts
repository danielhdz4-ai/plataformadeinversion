export type NavLink = { href: string; label: string };

export const MAIN_NAV: NavLink[] = [
  { href: "/como-funciona", label: "Cómo funciona" },
  { href: "/servicios", label: "Servicios" },
  { href: "/precios", label: "Precios" },
  { href: "/blog", label: "Blog" },
  { href: "/guias", label: "Guías" },
  { href: "/herramientas", label: "Herramientas" },
];

export const VENDER_NAV: NavLink = { href: "/vender", label: "Vender mi inmueble" };

export const FOOTER_COLUMNS: { title: string; links: NavLink[] }[] = [
  {
    title: "Producto",
    links: [
      { href: "/servicios", label: "Servicios" },
      { href: "/oportunidades", label: "Oportunidades" },
      { href: "/herramientas", label: "Herramientas gratis" },
      { href: "/precios", label: "Planes y precios" },
      { href: "/como-funciona", label: "Cómo funciona" },
    ],
  },
  {
    title: "Recursos",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/guias", label: "Guías de inversión" },
      { href: "/metodologia", label: "Metodología del score" },
      { href: "/fuentes-de-datos", label: "Fuentes de datos" },
      { href: "/faq", label: "Preguntas frecuentes" },
    ],
  },
  {
    title: "Propietarios",
    links: [
      { href: "/vender", label: "Vender a inversores" },
      { href: "/vender/barcelona", label: "Vender en Barcelona" },
      { href: "/inversores-patrimoniales", label: "Inversores patrimoniales" },
    ],
  },
  {
    title: "Empresa",
    links: [
      { href: "/sobre-nosotros", label: "Sobre nosotros" },
      { href: "/contacto", label: "Contacto" },
      { href: "/iniciar-sesion", label: "Iniciar sesión" },
      { href: "/registro", label: "Crear cuenta" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/aviso-legal", label: "Aviso legal" },
      { href: "/legal/privacidad", label: "Privacidad" },
      { href: "/legal/cookies", label: "Cookies" },
      { href: "/legal/terminos", label: "Términos y cancelación" },
    ],
  },
];
