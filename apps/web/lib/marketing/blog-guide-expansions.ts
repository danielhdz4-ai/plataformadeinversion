import type { Guide } from "@/lib/marketing/guides";

type Patch = Partial<Guide> & { slug: string };

const EXPANSIONS: Patch[] = [
  {
    slug: "que-es-el-roi-inmobiliario",
    publishedAt: "2026-09-18",
    sections: [
      {
        h: "Qué mide el ROI (y qué no)",
        p: [
          "El retorno sobre la inversión expresa en porcentaje cuánto genera el activo respecto al capital comprometido. En vivienda en alquiler no incluye la plusvalía futura salvo que la modeles aparte: hablamos de flujo de caja y renta.",
          "Un ROI del 6 % neto en un piso de 150.000 € con 25 % de entrada no equivale al 6 % sobre el precio total si tu caja aporta solo 45.000 € más impuestos: para decidir, compara siempre sobre el mismo denominador.",
        ],
      },
      {
        h: "Bruto, neto y cash-on-cash",
        ul: [
          "Bruto: renta anual ÷ precio de compra (sin gastos).",
          "Neto: (renta − gastos operativos − fiscalidad estimada) ÷ (precio + impuesto transmisión + cierre + reforma).",
          "Cash-on-cash: beneficio anual tras hipoteca ÷ dinero propio aportado (entrada + gastos).",
        ],
      },
      {
        h: "Ejemplo paso a paso",
        p: [
          "Compra 185.000 € en Valencia (ITP 10 %), gastos de cierre 3.200 €, reforma 8.000 €. Capital = 201.700 €. Alquiler 950 €/mes ⇒ 11.400 €/anos; provisionas 2.050 € de vacío, IBI, seguro y comunidad ⇒ 9.350 € netos operativos. ROI neto ≈ 4,64 % sobre capital total; si solo pusiste 60.000 € de entrada el cash-on-cash sube, pero el riesgo también.",
        ],
      },
      {
        h: "Benchmarks en España (orientativos)",
        p: [
          "En grandes ciudades el neto ronda el 3,5–5,5 % en compra tradicional; en periferia o pisos con descuento puede superar el 6 %. Por debajo del 3 % neto exige otro argumento: reforma fuerte, alquiler por habitaciones o expectativa de revalorización muy clara.",
        ],
      },
      {
        h: "Usar Radar Inversión",
        p: [
          "En cada ficha y en el feed de oportunidades calculamos ROI con la misma fórmula: renta estimada del mercado, provisión de gastos y precio de compra. Filtra por score y abre la calculadora para tu hipoteca real.",
        ],
      },
    ],
    faq: [
      { q: "¿El ROI incluye la subida del precio del piso?", a: "No en la definición base. Puedes proyectar plusvalía aparte, pero no la mezcles con el cash flow del alquiler." },
      { q: "¿Qué ROI es «bueno» en 2026?", a: "Depende de la zona y del riesgo; muchos inversores exigen ≥4,5 % neto en ciudades y ≥5,5 % en activos con ocupación o reforma." },
    ],
  },
  {
    slug: "rentabilidad-bruta-vs-neta",
    publishedAt: "2026-09-12",
    intro:
      "La bruta vende anuncios; la neta te dice si puedes dormir tranquilo cuando pagas la hipoteca. Esta guía ordena gastos, vacíos y fiscalidad para comparar pisos con la misma regla.",
    sections: [
      {
        h: "Por qué la bruta engaña",
        p: [
          "Dos pisos con 7 % bruto pueden quedar en 3,8 % y 5,2 % neto según IBI, comunidad, vacíos y impuesto de compra. Filtrar solo por bruta descarta oportunidades buenas y acepta activos frágiles.",
        ],
      },
      {
        h: "Gastos que restar siempre",
        ul: [
          "Impuesto de transmisiones o IVA + notaría + registro + gestoría.",
          "Comunidad, IBI, seguro (vivienda e impago si aplica).",
          "Mantenimiento y sustitución (provisiona 8–12 % de la renta).",
          "Vacíos: 2–4 semanas entre inquilinos en mercados normales.",
          "IRPF por rendimiento del capital inmobiliario.",
        ],
      },
      {
        h: "Tabla mental bruta → neta",
        p: [
          "Regla rápida: en compra de segunda mano con ITP 6–10 %, la neta suele ser 1,5–2,5 puntos por debajo de la bruta en condiciones normales. Si la diferencia es menor de 1 punto, probablemente no estás reservando vacíos o reforma.",
        ],
      },
      {
        h: "Compara igual en Radar",
        p: [
          "En el listado de oportunidades prioriza orden por ROI neto y revisa el desglose de renta estimada por barrio antes de abrir el anuncio en portal.",
        ],
      },
    ],
    faq: [
      { q: "¿La rentabilidad del portal es bruta o neta?", a: "Casi siempre bruta. Conviene recalcular con nuestra ficha o la calculadora." },
    ],
  },
  {
    slug: "cash-flow-inmobiliario",
    publishedAt: "2026-08-28",
    sections: [
      {
        h: "Cash flow mensual",
        p: [
          "Es lo que entra y sale cada mes: alquiler − cuota hipoteca − gastos − impuesto. Un ROI alto con cash flow negativo te expone si suben los tipos o tarda el desalojo.",
        ],
      },
      {
        h: "Palancar sin ahogarse",
        ul: [
          "Entrada 25–30 % en segunda residencia de alquiler.",
          "Reserva de 6 meses de cuota + gastos.",
          "Estrés del 1 %: si Euríbor sube 1 pp, ¿sigues positivo?",
        ],
      },
      {
        h: "Estrategias que mejoran cash flow",
        p: [
          "Alquiler por habitaciones en zonas universitarias, parking o trastero aparte, optimización fiscal con amortización de vivienda si procede.",
        ],
      },
      {
        h: "Simula en la app",
        p: [
          "La calculadora de compra para alquilar enlaza precio, entrada, tipo y gastos con la renta estimada del mismo activo.",
        ],
      },
    ],
    faq: [{ q: "¿Puedo tener ROI alto y cash flow negativo?", a: "Sí, con mucha deuda. Es arriesgado si dependes del cash para vivir del alquiler." }],
  },
  {
    slug: "itp-por-comunidad-autonoma",
    publishedAt: "2026-08-22",
    sections: [
      {
        h: "Qué es el ITP",
        p: [
          "El Impuesto de Transmisiones Patrimoniales grava la compra de vivienda usada. Lo paga el comprador, se autoliquida en la comunidad autónoma donde está el inmueble y entra en el denominador del ROI.",
        ],
      },
      {
        h: "Tipos orientativos (vivienda habitual, 2026)",
        ul: [
          "Madrid: 6 % general; bonificaciones para jóvenes y familia numerosa según normativa vigente.",
          "Cataluña: tramos hasta 10–11 % según importe.",
          "País Vasco y Navarra: régimen foral propio.",
          "Andalucía, Valencia, Baleares: escalas con tramos; revisa BOE autonómico al firmar.",
        ],
      },
      {
        h: "Errores frecuentes",
        ul: [
          "Confundir ITP con IVA (obra nueva).",
          "No presupuestar el ITP en el máximo precio de oferta.",
          "Olvidar plusvalía municipal del vendedor (puede frenar el cierre).",
        ],
      },
      {
        h: "Práctica inversor",
        p: [
          "Al comparar oportunidades en Radar Inversión, ajusta mentalmente el ITP de la CA antes de pujar. El mismo piso en dos municipios límite puede cambiar 8.000 € de impuesto.",
        ],
      },
    ],
    faq: [{ q: "¿El ITP reduce la rentabilidad?", a: "Sí: aumenta el capital invertido sin subir la renta. Inclúyelo siempre en la fórmula." }],
  },
  {
    slug: "valoracion-notarial-vs-tasacion",
    publishedAt: "2026-09-10",
    intro:
      "Para saber si un precio es razonable necesitas una referencia fiable. Los precios escriturados y las tasaciones miden cosas distintas, con distintos plazos y niveles de detalle. Esta guía explica cuándo usar cada una y cómo encajarlas en tu radar de inversión.",
    sections: [
      {
        h: "Precios notariales (estadística)",
        p: [
          "Son los importes declarados en escrituras de compraventa. Agregados por zona, dan el precio realmente pagado —no el del anuncio— y sirven para detectar descuentos o sobreprecio en un barrio.",
          "El retraso habitual es de algunos meses respecto al mercado activo; combinados con anuncios recientes te dan una banda de negociación objetiva.",
        ],
      },
      {
        h: "Tasación oficiales",
        p: [
          "La tasación bancaria valora un inmueble concreto, con visita, comparables y criterios homologados. La entidad la exige para hipoteca; el importe puede ser inferior al precio pactado si el banco quiere colchón.",
          "No sustituye un informe de mercado para inversión: el banco prioriza liquidez y riesgo de ejecución, no tu ROI objetivo.",
        ],
      },
      {
        h: "Cuándo usar cada una",
        ul: [
          "Filtrar cientos de anuncios: estadística notarial + precio/m² del CP en Radar Inversión.",
          "Negociar un descuento: compara anuncio vs mediana notarial del mismo barrio.",
          "Antes de firmar hipoteca: tasación del banco (obligatoria).",
          "Subasta o piso de banco: tasación judicial o de referencia del lote, no el precio de salida.",
        ],
      },
      {
        h: "Descuento vs mercado",
        p: [
          "Si el anuncio está un 15 % por debajo de la mediana notarial del mismo tipo de vivienda, merece due diligence. Si está un 5 % por debajo y necesita reforma de 25.000 €, el descuento real es menor.",
          "El score de oportunidad en la plataforma cruza precio anunciado, valoración orientativa y renta para priorizar fichas.",
        ],
      },
      {
        h: "Límites y sesgos",
        ul: [
          "Escrituras con precio declarado inferior (raro pero posible en operaciones antiguas).",
          "Tasación desactualizada en mercados calientes.",
          "Mezclar tipologías (ático vs bajo, reformado vs original).",
        ],
      },
      {
        h: "Siguiente paso",
        p: [
          "Abre el mapa de oportunidades, filtra por descuento y ROI, y valida cada ficha con la comparativa notarial del municipio antes de reservar visita.",
        ],
      },
    ],
    faq: [
      { q: "¿Puedo financiar más que la tasación?", a: "No con hipoteca regular: el banco presta sobre el mínimo entre precio y tasación, salvo excepciones comerciales." },
      { q: "¿Son públicos los datos notariales?", a: "Existen estadísticas agregadas y productos comerciales; en la app integramos referencias orientativas por zona." },
    ],
  },
  {
    slug: "checklist-antes-de-comprar",
    publishedAt: "2026-08-05",
    sections: [
      {
        h: "Antes de la visita",
        ul: [
          "ROI preliminar con renta estimada del barrio.",
          "Nota simple o informe registral (cargas, hipoteca, usufructo).",
          "Certificado energético y año de construcción (ITE si toca).",
        ],
      },
      {
        h: "En la visita",
        ul: [
          "Humedades, instalación eléctrica, ventanas, orientación, ruido.",
          "Comunidad: derramas pendientes, litigios, IBI y suministros.",
          "Vecindario y demanda de alquiler real (portales y precios).",
        ],
      },
      {
        h: "Antes del arras",
        ul: [
          "Contrato con condición suspensiva de financiación.",
          "ITP calculado y liquidez para cierre en 30–60 días.",
          "Plan de reforma con 2 presupuestos si aplica.",
        ],
      },
      {
        h: "Herramienta",
        p: [
          "Guarda la ficha en Radar Inversión, exporta datos y compara con otras tres oportunidades del mismo CP en el comparador.",
        ],
      },
    ],
    faq: [{ q: "¿Compro sin visitar?", a: "Solo en cartera banco/subasta con descuento enorme y asesor legal; nunca en compra tradicional sin ver el activo." }],
  },
  {
    slug: "comprar-piso-de-banco",
    publishedAt: "2026-07-20",
    sections: [
      {
        h: "Canales de cartera",
        p: [
          "Hipoges, Solvia, Altamira, Servihabitat y portales propios de cajas publican stock con descuentos del 15–35 %. El canal no elimina due diligence: ocupación y derramas siguen siendo críticas.",
        ],
      },
      {
        h: "Ventajas",
        ul: [
          "Precio de salida conocido y a veces financiación del grupo.",
          "Lotes repetitivos en la misma urbanización (comparar fácil).",
        ],
      },
      {
        h: "Riesgos",
        ul: [
          "Ocupación y suministros cortados.",
          "Estado interior desconocido y plazos de cierre cortos.",
          "Cláusulas as-is sin negociación.",
        ],
      },
      {
        h: "Cómo pujar con datos",
        p: [
          "Cruza cada activo con anuncios convencionales del mismo CP en Explorar. Si el descuento neto tras reforma legal es <20 %, prioriza compras tradicionales con visita.",
        ],
      },
    ],
    faq: [{ q: "¿Los pisos de banco tienen ITP?", a: "Sí, compra de segunda mano con ITP salvo que el banco venda como promoción con IVA (menos frecuente)." }],
  },
  {
    slug: "alquiler-por-habitaciones",
    publishedAt: "2026-07-08",
    sections: [
      {
        h: "Cuándo compensa",
        p: [
          "Zonas con demanda de habitaciones (universidad, hospitales, teletrabajo). Sube el cash flow pero aumenta rotación y gestión.",
        ],
      },
      {
        h: "Licencias y normativa",
        ul: [
          "Algunos municipios exigen licencia turística o limitan habitaciones.",
          "Contratos por habitación con depósito y régimen de suministros claro.",
        ],
      },
      {
        h: "Economía",
        p: [
          "Compara renta por habitación vs piso entero en el mismo edificio. Si el plus es <25 % y asumes más horas de gestión, revisa la estrategia.",
        ],
      },
      {
        h: "Modo habitaciones en scan",
        p: [
          "En el asistente de scan elige operación «por habitaciones» para filtrar rentabilidad con ese modelo de ingreso.",
        ],
      },
    ],
    faq: [{ q: "¿Sube el ROI?", a: "A menudo sí el bruto, pero los gastos y vacíos por habitación también suben. Modela neto." }],
  },
  {
    slug: "hipoteca-para-invertir",
    publishedAt: "2026-06-25",
    sections: [
      {
        h: "Producto adecuado",
        p: [
          "Hipoteca para segunda vivienda o inversión: entrada 30–40 %, tipo fijo o mixto si buscas previsibilidad de cash flow.",
        ],
      },
      {
        h: "Qué mira el banco",
        ul: [
          "Endeudamiento global y estabilidad de ingresos.",
          "Tasación vs precio de compra.",
          "Rentabilidad no siempre entra en scoring; aporta liquidez y experiencia.",
        ],
      },
      {
        h: "Apalancamiento inteligente",
        p: [
          "El cash-on-cash sube, pero el riesgo de tipo y vacío también. Mantén colchón de 6 meses y revisa el escenario Euríbor +1 pp.",
        ],
      },
      {
        h: "Simula",
        p: [
          "La calculadora integra cuota, impuestos y renta estimada del mismo activo que estás analizando en oportunidades.",
        ],
      },
    ],
    faq: [{ q: "¿Puedo poner solo el piso en garantía?", a: "Sí en muchas operaciones de inversión; el banco puede pedir más cobertura según perfil." }],
  },
];

export function applyBlogGuideExpansions(guides: Guide[]): void {
  for (const patch of EXPANSIONS) {
    const idx = guides.findIndex((g) => g.slug === patch.slug);
    if (idx < 0) continue;
    const base = guides[idx]!;
    guides[idx] = {
      ...base,
      ...patch,
      sections: patch.sections ?? base.sections,
      faq: patch.faq ?? base.faq,
      related: patch.related ?? base.related,
    };
  }
}