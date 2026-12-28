import type { CaptureLandingConfig } from "@/lib/marketing/capture-landings";

type EditorialPatch = Pick<CaptureLandingConfig, "prose" | "faq" | "imageStory">;

const PATCHES: Record<string, EditorialPatch> = {
  "invertir-alquiler-rentabilidad": {
    imageStory: [
      {
        title: "De la renta bruta al neto en una ficha",
        paragraphs: [
          "Un anuncio a 950 €/mes en un piso de 142.000 € presume 8 % bruto. En la ficha ves ITP del 10 % (Aragón), 2.800 € de cierre y renta con confianza B por comparables del barrio.",
          "El ROI neto cae a ~4,9 %: sigue siendo visitable si el descuento frente a valoración compensa el riesgo de vacío.",
        ],
        imageId: "interior-claro",
      },
      {
        title: "Comparar Valencia con Alicante sin trampas",
        paragraphs: [
          "Mismo orden por score en ambas ciudades: no mezclamos turístico ni estancias cortas en el residencial largo.",
        ],
        imageId: "bloques-arbolado",
      },
    ],
    prose: [
      {
        h2: "Buy-to-let: qué mirar antes del primer garaje en Idealista",
        paragraphs: [
          "El alquiler tradicional vive de márgenes pequeños: un punto de ITP o tres semanas de vacío anual marcan la diferencia entre un 5 % neto y una operación que solo sirve si revaloriza el barrio.",
          "Radar Inversión no sustituye la visita, pero obliga a cada anuncio a pasar por la misma calculadora antes de entrar en tu lista corta.",
        ],
      },
      {
        h2: "Renta: comparables primero, intuición después",
        paragraphs: [
          "Si en el CP hay suficientes alquileres recientes firmados en portales, estimamos con esa muestra. Si no, mostramos referencia SERPAVI o renta débil con etiqueta de confianza baja para que no priorices un titular falso.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Qué rentabilidad neta es razonable en alquiler largo en 2026?",
        a: "En ciudades grandes muchos inversores exigen ≥4,5 % neto sobre capital total (precio + ITP + cierre); en periferia o con descuento fuerte puede acercarse al 6 %. Depende de vacío, comunidad y fiscalidad autonómica.",
      },
      {
        q: "¿Incluís gastos de comunidad e IBI en el ROI?",
        a: "Aplicamos una provisión estándar (~18 % de la renta bruta) que cubre vacíos, IBI, seguro y mantenimiento. Puedes afinarla en la calculadora por ficha.",
      },
      {
        q: "¿Filtráis pisos para alquiler turístico?",
        a: "El escaparate prioriza residencial largo. Los anuncios claramente turísticos o ambiguos no compiten en el mismo ranking que buy-to-let.",
      },
      {
        q: "¿Puedo comparar pisos en distintas comunidades autónomas?",
        a: "Sí. El ITP se calcula según la CA del inmueble, no la tuya, para que comparar Zaragoza con Valencia sea justo.",
      },
      {
        q: "¿Garantizáis que el inquilino pague la renta estimada?",
        a: "No. La renta es orientativa según mercado; tú validas demanda, estado y normativa en visita.",
      },
      {
        q: "¿Sirve si compro con hipoteca?",
        a: "El score usa ROI sobre capital invertido total. Para cash-on-cash con entrada y cuota, abre la calculadora y carga tu hipoteca.",
      },
      {
        q: "¿Cómo sé si el descuento es real?",
        a: "Solo etiquetamos descuento verificado con confianza A/B frente a valoración del CP. Un «10 % bajo» en el titular sin datos no cuenta igual.",
      },
      {
        q: "¿Puedo guardar zonas y recibir avisos?",
        a: "En Starter/Plus guardas CP y umbrales; las alertas email avisan cuando entra algo que cumple tu rentabilidad mínima.",
      },
      {
        q: "¿De dónde sale la valoración de referencia?",
        a: "Estadísticas notariales y modelo documentado en /metodologia. No es tasación oficial para hipoteca.",
      },
      {
        q: "¿Hay permanencia o tarjeta para probar?",
        a: "Plan Gratis sin tarjeta: escaparate real y un escaneo al mes para validar el método.",
      },
    ],
  },
  "primer-piso-inversion": {
    imageStory: [
      {
        title: "Tu primera shortlist en diez minutos",
        paragraphs: [
          "Registro, filtro por precio máximo y orden por score: de cientos de anuncios a una lista de ocho fichas con ROI y descuento en la misma pantalla.",
        ],
        imageId: "reunion-1",
      },
      {
        title: "Qué llevar impreso a la visita",
        paragraphs: [
          "Desglose de ITP, renta estimada y enlace al portal: negocias con números, no solo con sensaciones.",
        ],
        imageId: "interior-claro",
      },
    ],
    prose: [
      {
        h2: "Guía paso a paso para tu primer piso de inversión",
        paragraphs: [
          "Este recorrido asume que compras para alquilar (no para vivir) y que aún no tienes cartera. El objetivo es no aprender a base de errores caros.",
        ],
      },
      {
        h2: "Paso 1 — Cifra tu capital real",
        paragraphs: [
          "Suma entrada, ITP, notaría, registro y al menos 5.000 € de colchón (reforma menor + vacío). Si el banco financia el 70 %, tu cash-on-cash será distinto del ROI sobre precio total: mira ambos.",
        ],
        ul: [
          "Entrada + impuestos + cierre = dinero que sale sí o sí del bolsillo.",
          "Reserva 6 meses de cuota si hay hipoteca, aunque esperes alquilar rápido.",
        ],
      },
      {
        h2: "Paso 2 — Elige una o dos ciudades y tope de precio",
        paragraphs: [
          "Mejor dominar un mercado que dispersarte. Un primer inversor suele acertar con pisos entre 90.000 € y 180.000 € en capitales de provincia o barrios periféricos de grandes ciudades.",
        ],
      },
      {
        h2: "Paso 3 — Filtra en el radar, no en el portal",
        ul: [
          "Ordena por score o ROI neto, no por «más barato».",
          "Descarta confianza de renta C/D salvo que vayas a comprobar tú mismo la demanda.",
          "Quédate con 8–12 fichas; imprime o guarda favoritos.",
        ],
      },
      {
        h2: "Paso 4 — Visitas con checklist",
        ul: [
          "Comunidad: derramas, deudas, actitud de vecinos.",
          "Orientación, ruido, humedades y estado de instalaciones.",
          "Licencia de alquiler o habitaciones según ayuntamiento.",
        ],
      },
      {
        h2: "Paso 5 — Oferta con techo",
        paragraphs: [
          "Tu techo = precio donde el ROI neto sigue cumpliendo tu mínimo tras ITP y una semana de negociación. Si el vendedor no cede, el radar ya te muestra la siguiente ficha comparable.",
        ],
      },
      {
        h2: "Paso 6 — Cierre y gestión",
        paragraphs: [
          "Gestoría, seguro de impago si aplica, contrato y alta de suministros. El primer año es aprendizaje: registra gastos reales para calibrar la próxima compra.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Cuánto dinero necesito para mi primer piso?",
        a: "Muy orientativo: con 35.000–55.000 € de liquidez puedes plantear entrada + ITP + cierre en muchas provincias; en Madrid o Barcelona el ticket sube. Usa la calculadora con tu escenario.",
      },
      {
        q: "¿Compro cerca de casa o lejos?",
        a: "Cerca facilita visitas y urgencias; lejos puede rentar más si contratas gestor fiable. No compres donde no puedas resolver un percance en 48 h.",
      },
      {
        q: "¿Piso nuevo, seminuevo o a reformar?",
        a: "Nuevo reduce sorpresas de obra pero suele comprimir yield. A reformar exige presupuesto disciplinado; el primer piso suele ser más seguro sin obra grande.",
      },
      {
        q: "¿Hipoteca de inversión o solo ahorro?",
        a: "El apalancamiento sube cash-on-cash y riesgo de tipo. Pide simulación al banco con tasación ≠ precio de anuncio.",
      },
      {
        q: "¿Qué ROI mínimo pido siendo principiante?",
        a: "Muchos empiezan con ≥4,5 % neto en ciudad o ≥5 % en activos con más fricción. Por debajo de 3,5 % neto necesitas otro argumento claro (reforma, habitaciones, patrimonio).",
      },
      {
        q: "¿Radar Inversión sustituye a un asesor?",
        a: "No. Ordena datos y evita comparar manzanas con peras; gestoría, banco y abogado siguen siendo imprescindibles.",
      },
      {
        q: "¿Qué plan necesito al empezar?",
        a: "Gratis basta para explorar y un escaneo mensual. Cuando tengas CP claro, Starter aporta escáner ilimitado y alertas.",
      },
      {
        q: "¿Cómo evito estafas o anuncios falsos?",
        a: "Trabaja siempre con el enlace al portal original, visita presencial y comprueba cargas en nota simple antes de arras.",
      },
      {
        q: "¿Debo constituir una SL desde el primer piso?",
        a: "Depende de patrimonio y fiscalidad personal; es decisión de gestor/asesor, no del radar.",
      },
      {
        q: "¿Puedo alquilar por habitaciones en mi primer piso?",
        a: "Puede subir renta bruta pero añade rotación y normativa municipal. Muchos principiantes empiezan por alquiler entero y luego diversifican.",
      },
    ],
  },
  "escanear-zona-codigo-postal": {
    imageStory: [
      {
        title: "Escáner 28029 vs 46020 en el mismo mapa",
        paragraphs: [
          "Dos CP en la misma sesión: ves densidad de pins, score medio y outliers con descuento sin mezclar barrios a kilómetros de distancia.",
        ],
        imageId: "skyline-tejados",
      },
    ],
    prose: [
      {
        h2: "Cuándo usar CP frente a dibujar polígono",
        paragraphs: [
          "El código postal sirve para una primera foto del mercado. El polígono encaja cuando tu tesis es un barrio concreto (metro, campus, polígono industrial cercano) que no coincide con límites postales.",
        ],
      },
      {
        h2: "Leer el mapa sin enamorarte del primer pin",
        paragraphs: [
          "Ordena por score, no por proximidad visual. Un pin barato puede tener renta sin comparables; la ficha explica por qué baja en el ranking.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Cuántos escaneos tengo en plan Gratis?",
        a: "Uno al mes. Starter y Plus amplían escaneos y permiten guardar zonas.",
      },
      {
        q: "¿Puedo escanear varios CP a la vez?",
        a: "Cada escaneo es una zona; puedes comparar resultados guardando favoritos de cada CP.",
      },
      {
        q: "¿El radio del escáner es fijo?",
        a: "Se adapta a la densidad del área para no arrastrar barrios no comparables.",
      },
      {
        q: "¿Incluye garajes y trasteros?",
        a: "El ranking prioriza vivienda residencial; otros activos no compiten por el mismo score.",
      },
      {
        q: "¿Se actualiza el stock?",
        a: "El catálogo se refresca a diario; un escaneo repetido puede mostrar altas y bajas nuevas.",
      },
      {
        q: "¿Puedo exportar resultados?",
        a: "En planes de pago puedes trabajar listas y alertas; consulta /precios para límites actuales.",
      },
      {
        q: "¿Funciona en pueblos pequeños?",
        a: "Sí, pero con pocos anuncios el score penaliza datos incompletos; espera menos densidad que en capital.",
      },
      {
        q: "¿El escáner sustituye al estudio de mercado?",
        a: "No. Es la primera capa para decidir dónde profundizar con visitas y comparables.",
      },
    ],
  },
  "alertas-pisos-bajo-mercado": {
    imageStory: [
      {
        title: "Un email, una ficha, un enlace al portal",
        paragraphs: [
          "Sin capturas de Telegram: cada alerta trae score, descuento, ROI y URL del anuncio para actuar en horas, no en días.",
        ],
        imageId: "torre-oscura",
      },
    ],
    prose: [
      {
        h2: "Configurar alertas sin inundarte",
        paragraphs: [
          "Mejor pocas zonas con umbrales estrictos que toda España con descuento >5 %. Empieza con descuento verificado mínimo y precio tope acorde a tu banco.",
        ],
      },
      {
        h2: "Qué hacer cuando suena la alerta",
        ul: [
          "Abre la ficha y comprueba confianza de valoración y renta.",
          "Si encaja, visita o reserva cita en el portal el mismo día.",
          "Si el anuncio cae, el histórico te ayuda a calibrar si el mercado se mueve rápido en ese CP.",
        ],
      },
    ],
    faq: [
      {
        q: "¿En qué planes hay alertas por email?",
        a: "Starter y Plus. Gratis permite explorar escaparate y probar un escaneo.",
      },
      {
        q: "¿Puedo alertar por ROI y no solo por descuento?",
        a: "Sí, combina umbrales de rentabilidad, descuento y score según la configuración de tu cuenta.",
      },
      {
        q: "¿Cuántas zonas puedo vigilar?",
        a: "Depende del plan; revisa límites actualizados en /precios.",
      },
      {
        q: "¿Las alertas incluyen pisos de bancos?",
        a: "Sí si cumplen tus filtros; servicers y particulares comparten cola.",
      },
      {
        q: "¿Con qué frecuencia se envían?",
        a: "Cuando entra novedad que cruza tus umbrales tras la sincronización del catálogo, no en digest vacío.",
      },
      {
        q: "¿Puedo silenciar una zona temporalmente?",
        a: "Pausa o edita la alerta desde tu cuenta sin perder la configuración.",
      },
      {
        q: "¿Qué pasa si el precio baja después de la alerta?",
        a: "Puede disparar nueva notificación si sigue cumpliendo criterios y el cambio es material.",
      },
      {
        q: "¿Sirve para subastas?",
        a: "Las alertas cubren anuncios en portales indexados; subastas judiciales tienen calendarios distintos.",
      },
      {
        q: "¿Recibiré spam de todo el país?",
        a: "Solo lo que tú defines por CP/polígono y umbrales; sin listas masivas genéricas.",
      },
    ],
  },
  "piso-reforma-reventa": {
    imageStory: [
      {
        title: "Ejemplo real de números (ilustrativo, CP urbano)",
        paragraphs: [
          "Piso 72 m² en planta baja a reformar en ciudad de provincia: anuncio 82.500 €. Valoración de referencia del CP ~102.000 € → descuento bruto ~19 % antes de obra.",
          "Presupuesto obra conservador 24.000 € (cocina, baño, suelo, electricidad parcial). ITP 8 % + cierre 3.100 €. Capital comprometido ~112.100 €.",
          "Comparable de venta reformado en el mismo edificio: 118.000–122.000 €. Margen bruto antes de impuestos de reventa y comercialización: ~6.000–10.000 € si compras al precio anunciado y ejecutas obra en presupuesto.",
          "Si el anuncio sube a 92.000 € o la obra se va a 32.000 €, el margen desaparece: por eso el radar exige disciplina en entrada y partida de reforma en la calculadora.",
        ],
        imageId: "piso-a-reformar-salon",
      },
      {
        title: "Cuándo tiene más sentido alquilar que revender",
        paragraphs: [
          "Si el ARV comparativo solo suma 8.000 € pero el alquiler neto da 5,2 %, el flip puede ser la peor palanca; la ficha muestra ambos escenarios.",
        ],
        imageId: "piso-a-reformar-obra",
      },
    ],
    prose: [
      {
        h2: "Flipping: comprar margen, no solo «piso barato»",
        paragraphs: [
          "Un piso a reformar barato suele serlo por planta, humedad, comunidad conflictiva o licencias. El descuento frente a valoración notarial es el primer filtro; la visita con arquitecto o maestro es el segundo.",
        ],
      },
      {
        h2: "Desglose del ejemplo: compra, obra y salida",
        ul: [
          "Compra 82.500 € + ITP 6.600 € (8 %) + notaría/registro 3.100 € = 92.200 € sin obra.",
          "Obra 24.000 € IVA incl. con contingencia del 10 % ya integrada en esa cifra.",
          "Coste total ~116.200 € frente a venta objetivo 119.000 € (comparable bajo) → holgura estrecha; negociar entrada a 78.000 € cambia el proyecto.",
          "Tiempo: 4–6 meses obra + 2–4 meses venta = coste de oportunidad y IBI/comunidad que debes sumar.",
        ],
      },
      {
        h2: "Errores típicos en reventa",
        paragraphs: [
          "Subestimar obra en edificios con humedad estructural, sobrestimar ARV copiando el anuncio más caro del portal sin transacción, olvidar plusvalía municipal y comisión de agencia en la salida.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Incluís presupuesto de reforma automático?",
        a: "No tasamos obra. Cargas tu partida en la calculadora; el radar no inventa costes de reforma.",
      },
      {
        q: "¿Cómo estimáis el precio de venta después de reformar?",
        a: "Con comparables de venta en el entorno cuando hay muestra; si no, mostramos incertidumbre en la confianza.",
      },
      {
        q: "¿Flipping con hipoteca o solo cash?",
        a: "Cash acelera cierre y obra; hipoteca puente es decisión bancaria. Simula coste de capital en tu Excel.",
      },
      {
        q: "¿Qué ITP aplicáis en el ejemplo?",
        a: "El de la CA del inmueble; en el ejemplo usamos 8 % ilustrativo de provincia con tipo intermedio.",
      },
      {
        q: "¿Y la plusvalía municipal al vender?",
        a: "No la calculamos; gestoría local debe estimarla según ayuntamiento.",
      },
      {
        q: "¿Compensa reformar planta baja interior?",
        a: "Solo si el comparable demuestra prima de venta; muchas plantas bajas tienen descuento permanente de mercado.",
      },
      {
        q: "¿Gestionáis licencia de obras?",
        a: "No. Verifica con el ayuntamiento antes de comprar si la reforma es integral.",
      },
      {
        q: "¿Puedo alquilar en lugar de vender tras reformar?",
        a: "Sí; compara ROI neto de alquiler frente a margen de reventa en la misma ficha.",
      },
      {
        q: "¿Los pisos de banco a reformar salen aquí?",
        a: "Sí si están publicados en portales que indexamos; comparten score con particulares.",
      },
      {
        q: "¿Qué margen mínimo buscan flippers expertos?",
        a: "Regla orientativa: ≥15–20 % sobre coste total (compra+obra+holding) en operaciones de 6–9 meses, o el riesgo no compensa.",
      },
    ],
  },
  "invertir-habitaciones-vs-piso": {
    imageStory: [
      {
        title: "Misma dirección, dos modelos de ingreso",
        paragraphs: [
          "En zonas universitarias la habitación a 420 € frente a piso entero a 1.050 € cambia vacío y gestión; la ficha separa comparables cuando existen.",
        ],
        imageId: "interior-calido",
      },
    ],
    prose: [
      {
        h2: "Habitaciones: más caja, más operación",
        paragraphs: [
          "Coliving y alquiler por habitación suben ingresos brutos pero multiplican rotación, limpieza y conflictos entre inquilinos. Exige contratos claros y, en muchos municipios, licencia específica.",
        ],
      },
      {
        h2: "Piso entero: menos fricción, yield menor",
        paragraphs: [
          "Una familia o pareja estable reduce horas de gestión. El ROI neto puede ser más bajo que habitaciones pero con menor dispersión de resultados.",
        ],
      },
    ],
    faq: [
      {
        q: "¿En qué ciudades compensan más las habitaciones?",
        a: "Suele haber demanda en campus, hospitales y polos tecnológicos; comprueba normativa municipal antes de comprar.",
      },
      {
        q: "¿Cómo estimáis renta por habitación?",
        a: "Con comparables de habitación en el entorno; si no hay muestra, no inflamos el yield dividiendo el alquiler entero entre cuatro.",
      },
      {
        q: "¿Qué plan muestra comparables de habitación?",
        a: "Escenarios avanzados en Plus; detalle en /precios.",
      },
      {
        q: "¿Hace falta licencia de alquiler de habitaciones?",
        a: "Depende del ayuntamiento; en visita pregunta y confirma por escrito con gestoría.",
      },
      {
        q: "¿Sube el seguro o la comunidad?",
        a: "Comunidad igual; seguro y gastos de gestión suelen ser mayores por rotación.",
      },
      {
        q: "¿Puedo convertir de entero a habitaciones después?",
        a: "Es posible si la normativa y distribución lo permiten; reforma y licencia son coste a sumar.",
      },
      {
        q: "¿IRPF distinto por habitación?",
        a: "Sigue siendo rendimiento de capital inmobiliario; consulta asesor por deducciones.",
      },
      {
        q: "¿El radar filtra pisos ya anunciados por habitaciones?",
        a: "Los clasificamos según anuncio; puedes comparar estrategias en la misma zona.",
      },
    ],
  },
  "pisos-bancos-servicers": {
    imageStory: [
      {
        title: "Mismo edificio: servicer vs particular",
        paragraphs: [
          "Un activo Hipoges en el portal a 94.000 € puede verse competitivo hasta que el vecino particular a 91.000 € tiene mejor score por renta con confianza A.",
        ],
        imageId: "edificio-ladrillo-balcones",
      },
    ],
    prose: [
      {
        h2: "Servicers no siempre equivalen a «ganga»",
        paragraphs: [
          "El banco pricea con descuento visible pero a veces arrastra estado deficiente o trámites lentos. El descuento verificado compara con notariales del CP, no con el folleto comercial.",
        ],
      },
      {
        h2: "Tramitación: qué esperar",
        paragraphs: [
          "Plazos de aceptación, documentación de solvencia y firma en notaría pueden ser más rígidos que con particular. El margen debe compensar tiempo y coste de oportunidad.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Qué servicers indexáis?",
        a: "Activos publicados en portales que seguimos (Hipoges, Solvia, Altamira, Servihabitat y otros según fuente), siempre con enlace al anuncio.",
      },
      {
        q: "¿Sois agente del banco?",
        a: "No. No cobramos comisión al vendedor ni cerramos la operación.",
      },
      {
        q: "¿Incluye subasta judicial?",
        a: "No es el foco; cubrimos venta directa en portales. Subastas tienen reglas y plazos distintos.",
      },
      {
        q: "¿Puedo negociar precio con el servicer?",
        a: "A menudo hay margen; lleva comparables del radar a la negociación.",
      },
      {
        q: "¿Vienen ocupados?",
        a: "Algunos sí. La ficha señala riesgo; due diligence legal es obligatoria.",
      },
      {
        q: "¿Financiación más difícil?",
        a: "Algunos bancos financian mejor sus propios activos; pregunta a tu entidad antes de pujar.",
      },
      {
        q: "¿Por qué a veces no hay foto?",
        a: "Sin imagen fiable no entran al escaparate; evitamos placeholders grises.",
      },
      {
        q: "¿ITP igual que con particular?",
        a: "Sí, según CA del inmueble y tipo de vivienda.",
      },
      {
        q: "¿ROI incluye comisión al comprador?",
        a: "No hay comisión de plataforma; comisión de agencia del vendedor no cambia tu ITP ni entrada.",
      },
      {
        q: "¿Cómo filtro solo bancos en el radar?",
        a: "Usa vistas y filtros del escaparate; esta landing prioriza stock de servicers en los carruseles.",
      },
    ],
  },
  "como-funciona-radar-inversion": {
    imageStory: [
      {
        title: "Una tarjeta, todos los números",
        paragraphs: [
          "Precio de anuncio, valoración de referencia, renta mensual estimada, ROI neto y score 0–100 en la misma vista antes de abrir el portal.",
          "El enlace al anuncio original queda un clic: negocias con el vendedor, no con nosotros.",
        ],
        imageId: "edificio-moderno",
      },
      {
        title: "Datos oficiales como ancla, no como decoración",
        paragraphs: [
          "Notariado, Catastro e INE alimentan la valoración del CP. Si el dato es débil, el score lo dice — no escondemos incertidumbre.",
        ],
        imageId: "interior-calido",
      },
      {
        title: "De la home al ROI en dos minutos",
        paragraphs: [
          "Registro sin tarjeta, escaparate real y calculadora. Cuando necesites escáner recurrente o alertas, Stripe cobra Starter o Plus sin permanencia documentada en /precios.",
        ],
        imageId: "reunion-1",
      },
    ],
    prose: [
      {
        h2: "Paso 1: inventario que se actualiza solo",
        paragraphs: [
          "Los scrapers recorren portales públicos de venta (y alquiler para comparables) y marcan cada anuncio con la fecha en que lo vimos. Si deja de publicarse, deja de entrar en el radar: no dependes de limpiar a mano.",
          "Eso alimenta el mapa nacional, el escaparate de oportunidades y las búsquedas por código postal con la misma taxonomía.",
        ],
      },
      {
        h2: "Paso 2: valoración y renta en cada ficha",
        paragraphs: [
          "Para cada piso residencial calculamos una valoración de referencia con estadísticas del entorno y estimamos alquiler con comparables cercanos cuando hay muestra suficiente.",
          "El descuento verificado solo aparece si la confianza en valoración y renta alcanza el nivel publicado en /metodologia.",
        ],
      },
      {
        h2: "Paso 3: score explicable y ROI neto",
        paragraphs: [
          "El ranking combina descuento, rentabilidad neta, calidad de datos y frescura. Puedes abrir el desglose punto a punto en la ficha.",
          "La calculadora suma ITP de tu comunidad autónoma, notaría, registro y una provisión de vacíos para comparar operaciones sin Excel.",
        ],
      },
      {
        h2: "Qué incluye Gratis frente a planes de pago",
        ul: [
          "Gratis: escaparate, score, calculadora y un escaneo de zona al mes.",
          "Starter: más escaneos, alertas email por umbrales y guardado de zonas.",
          "Plus: comparables avanzados, habitaciones y límites ampliados.",
          "Pago: checkout con tarjeta vía Stripe desde /app/premium tras iniciar sesión.",
        ],
      },
      {
        h2: "Para quién es Radar Inversión",
        paragraphs: [
          "Inversores buy-to-let, patrimoniales que diversifican por CCAA y compradores de primer piso que quieren método antes de visitar.",
          "No somos agencia ni intermediarios: analizamos anuncios públicos y te llevamos al portal para cerrar la operación.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Es legal usar datos de portales?",
        a: "Trabajamos sobre anuncios públicos y enlazamos al origen. No republicamos el anuncio completo como portal competidor.",
      },
      {
        q: "¿Necesito tarjeta para probar?",
        a: "No en plan Gratis. Stripe solo entra si eliges Starter o Plus.",
      },
      {
        q: "¿Cómo cancelo la suscripción?",
        a: "Desde el portal de cliente de Stripe enlazado en tu cuenta; sin llamadas comerciales.",
      },
      {
        q: "¿El score sustituye una tasación?",
        a: "No. Es priorización para invertir tiempo; el banco o tasador oficial manda en hipoteca.",
      },
      {
        q: "¿Mostráis pisos de bancos y particulares juntos?",
        a: "Sí, misma score card para servicers y mercado libre.",
      },
      {
        q: "¿Puedo usarlo solo desde el móvil?",
        a: "Sí, la web está pensada para revisar oportunidades en cualquier dispositivo.",
      },
      {
        q: "¿Con qué frecuencia cambia el escaparate?",
        a: "A diario, cuando refrescamos catálogo y vitrina tras sincronización de datos.",
      },
      {
        q: "¿Ofrecéis asesoramiento financiero?",
        a: "No. Mostramos estimaciones basadas en datos públicos; consulta gestoría y abogado antes de firmar.",
      },
    ],
  },
  "escaner-inversion-inmobiliaria": {
    imageStory: [
      {
        title: "CP de cinco dígitos o polígono a mano",
        paragraphs: [
          "Escribes 28029 o dibujas el barrio alrededor del metro: el radar ajusta el radio para no mezclar zonas inconexas.",
        ],
        imageId: "skyline-tejados",
      },
      {
        title: "Pins con la misma tarjeta que Oportunidades",
        paragraphs: [
          "Clic en el mapa: abres ficha con score, descuento, renta y ROI sin exportar a otra herramienta.",
        ],
        imageId: "bloques-arbolado",
      },
    ],
    prose: [
      {
        h2: "Cuándo usar el escáner (y cuándo no)",
        paragraphs: [
          "Úsalo cuando ya sabes ciudad o barrio y quieres una lista corta ordenada por datos, no por orden aleatorio del portal.",
          "No sustituye due diligence: después del escaneo visitas, pides nota simple y validas renta en el vecindario.",
        ],
      },
      {
        h2: "Flujo típico en cinco minutos",
        ul: [
          "Regístrate en Gratis (sin tarjeta).",
          "Ve a Explorar o crea un escaneo nuevo con CP o polígono.",
          "Ordena por score o por descuento verificado.",
          "Guarda favoritos y, en Starter/Plus, configura alerta si el precio baja o entra mejor stock.",
          "Contrata con Stripe solo si necesitas más escaneos o emails automáticos.",
        ],
      },
      {
        h2: "Frescura en la zona escaneada",
        paragraphs: [
          "En ingestión profunda de polígono volvemos a raspar la zona y archivamos anuncios que ya no aparecen en portales, para que el mapa no sea un catálogo muerto.",
          "A escala nacional un job diario hace lo mismo con ventas sin señal reciente.",
        ],
      },
      {
        h2: "Límites por plan",
        paragraphs: [
          "Consulta cupos actualizados en /precios. La idea es que pruebes el método en Gratis y pagues cuando el escáner sea parte de tu rutina semanal.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Cuántos escaneos incluye el plan Gratis?",
        a: "Uno al mes para validar el producto en tu CP.",
      },
      {
        q: "¿Puedo escanear toda España de golpe?",
        a: "Cada escaneo es una zona acotada; para cobertura nacional usa el escaparate y filtros globales.",
      },
      {
        q: "¿Incluye Idealista?",
        a: "Donde el ingest está activo para cada portal; el detalle por fuente está en /fuentes-de-datos.",
      },
      {
        q: "¿Qué pasa si no hay pisos en mi pueblo?",
        a: "Verás poca densidad; amplía radio o prueba capital de provincia cercana.",
      },
      {
        q: "¿Cómo pago Starter para más escaneos?",
        a: "Inicia sesión, entra en Premium y elige plan; Stripe procesa el pago mensual.",
      },
      {
        q: "¿El escáner calcula ITP de mi CCAA?",
        a: "Sí en ficha y calculadora, según la comunidad del inmueble.",
      },
      {
        q: "¿Puedo compartir el escaneo con mi socio?",
        a: "Puedes enviar enlaces a fichas; cuentas y alertas son por usuario.",
      },
      {
        q: "¿Exportáis a Excel?",
        a: "Priorizamos trabajo dentro de la app y alertas; revisa funciones actuales en /servicios.",
      },
    ],
  },
  "encontrar-chollos-inmobiliarios": {
    imageStory: [
      {
        title: "Chollo ≠ titular en mayúsculas",
        paragraphs: [
          "Filtramos garajes, locales y rentas heurísticas sin comparables. Lo que queda tiene foto real y números auditables.",
        ],
        imageId: "piso-a-reformar-salon",
      },
      {
        title: "Alertas cuando el mercado se mueve",
        paragraphs: [
          "Configuras descuento mínimo y precio tope por CP; el email llega con enlace a ficha y al portal para no perder el timing.",
        ],
        imageId: "torre-oscura",
      },
    ],
    prose: [
      {
        h2: "Definición de chollo en Radar Inversión",
        paragraphs: [
          "Usamos «oportunidad» solo cuando descuento verificado, rentabilidad neta razonable y score alto coinciden. Un precio bajo por estado ruinoso no es chollo automático: la calculadora te deja cargar reforma.",
        ],
      },
      {
        h2: "Dónde buscar primero",
        ul: [
          "Escaparate nacional ordenado por score (entrada sin fricción).",
          "Escáner del barrio donde ya tienes financiación o gestoría.",
          "Alertas en Starter/Plus para CP concretos.",
          "Landings /oportunidades por ciudad cuando buscas SEO local.",
        ],
      },
      {
        h2: "Errores que matan la rentabilidad",
        paragraphs: [
          "Comparar solo precio de anuncio sin ITP, confiar en rentas «de boca» del vendedor o ignorar vacíos anualiza pérdidas mayores que un 5 % de descuento extra.",
          "El radar estandariza esos costes para que descartes antes de reservar visita.",
        ],
      },
      {
        h2: "De la alerta a la oferta",
        paragraphs: [
          "Cuando llega el email, abre ficha, comprueba confianza A/B, revisa comparables y pasa al portal en el mismo día si el núcleo urbano es líquido.",
          "Los mejores descuentos en servicers y particulares suelen durar pocos días en mercados calientes.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Garantizáis que sea chollo?",
        a: "No. Ofrecemos datos para priorizar; la operación la cierras tú con due diligence.",
      },
      {
        q: "¿Cuántas oportunidades hay hoy?",
        a: "La vitrina verificada se actualiza a diario; el contador en home y API refleja el snapshot.",
      },
      {
        q: "¿Puedo filtrar solo pisos de banco?",
        a: "Sí, por portal y fichas; también tenemos landings de servicers.",
      },
      {
        q: "¿Hay permanencia en la suscripción?",
        a: "Consulta condiciones en /legal/terminos y portal Stripe; el producto apuesta por baja fricción.",
      },
      {
        q: "¿Los chollos son solo reformas?",
        a: "No: entran bien cotizados con descuento, alta renta relativa o mixtos; reforma se modela en calculadora.",
      },
      {
        q: "¿Por qué no veo el mismo piso que en Fotocasa?",
        a: "Si archivamos por baja o filtros de calidad, deja de listarse aunque recuerdes el histórico.",
      },
      {
        q: "¿Puedo probar alertas sin pagar?",
        a: "Las alertas email están en planes de pago; Gratis sirve para ver escaparate y calibrar umbrales.",
      },
      {
        q: "¿Cómo mejoro el ranking en Google de mi búsqueda?",
        a: "Usa nuestras guías en /guias y /metodologia; las landings de captación enlazan intención comercial con contenido útil.",
      },
    ],
  },
  "radar-sin-ruido-portales": {
    imageStory: [
      {
        title: "De 400 pestañas a 10 fichas",
        paragraphs: [
          "Un inversor part-time dedicó una tarde a ordenar por score nacional con tope de precio: tres visitas la semana siguiente, cero scroll infinito.",
        ],
        imageId: "edificio-moderno",
      },
    ],
    prose: [
      {
        h2: "Por qué los portales optimizan clics, no tu ROI",
        paragraphs: [
          "El negocio del portal es visibilidad del anunciante. Nuestro negocio es que compares con la misma regla y descartes rápido lo que no cumple tesis.",
        ],
      },
      {
        h2: "Rutina semanal sugerida",
        ul: [
          "Lunes: revisar alertas y favoritos.",
          "Miércoles: escanear un CP nuevo si buscas diversificar.",
          "Viernes: recalcular ROI con hipoteca actualizada si el Euríbor se movió.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Sustituye a Idealista o Fotocasa?",
        a: "No los elimina: enlazamos al anuncio original para pujar. Priorizamos y ordenamos.",
      },
      {
        q: "¿Cuántos anuncios analizáis?",
        a: "Decenas de miles de activos geocodificados; el contador del escaparate muestra orden de magnitud actualizado.",
      },
      {
        q: "¿Por qué no veo el piso más barato de España?",
        a: "A veces es un garaje, local mal clasificado o anuncio sin datos; el radar depura basura antes del ranking.",
      },
      {
        q: "¿Funciona en móvil?",
        a: "Sí, la web está optimizada para revisar oportunidades desde el teléfono.",
      },
      {
        q: "¿Puedo compartir fichas con un socio?",
        a: "Enlace a ficha y al portal; funciones de equipo según plan en /precios.",
      },
      {
        q: "¿Hay extensiones de navegador?",
        a: "No necesarias: el valor está en ranking centralizado y alertas.",
      },
      {
        q: "¿Cada cuánto se actualiza el score?",
        a: "Cuando cambia precio, renta estimada o entra nuevo comparable relevante.",
      },
      {
        q: "¿Mostráis anuncios patrocinados?",
        a: "No vendemos posiciones en el ranking; el score es el orden.",
      },
      {
        q: "¿Gratis de verdad?",
        a: "Plan Gratis sin tarjeta con escaparate real; funciones avanzadas de pago.",
      },
    ],
  },
  "que-es-radar-inversion": {
    imageStory: [
      {
        title: "Un solo sitio para todo el recorrido de inversión",
        paragraphs: [
          "Antes abrías Idealista, un Excel de rentas, el PDF del notariado y tres calculadoras distintas. Radar Inversión concentra inventario activo, valoración orientativa, renta estimada y score en la misma ficha navegable.",
          "Puedes empezar en el escaparate nacional, pasar por chollos económicos, lanzar un escáner en un barrio que te interese o filtrar pisos de banca —siempre con las mismas reglas de ranking.",
        ],
        imageId: "skyline-tejados",
      },
      {
        title: "Registro en un paso, prueba real antes de pagar",
        paragraphs: [
          "Crea cuenta con email o Google: en minutos ves oportunidades verificadas del escaparate (plan Gratis). Cuando necesites escáner recurrente, alertas o fichas completas, contratas Starter o Plus por Stripe sin permanencia.",
        ],
        imageId: "reunion-1",
      },
    ],
    prose: [
      {
        h2: "Qué es Radar Inversión en una frase",
        paragraphs: [
          "Radar Inversión es una plataforma web diseñada para buscar las mejores oportunidades en el sector inmobiliario español: vivienda para alquilar, reformar, comprar bajo valoración o analizar en cartera, con datos publicados y score explicable.",
          "No somos intermediarios de la compraventa: somos software de inteligencia para inversores particulares, patrimoniales y pequeños fondos que quieren dejar de comparar anuncios a ojo.",
        ],
      },
      {
        h2: "Todo el sector inmobiliario español, un solo radar",
        paragraphs: [
          "Agregamos señal de portales generalistas, especializados, bancos y servicers cuando hay listado geocodificable. El motor descarta ruido (garajes mal clasificados, precios imposibles, rentas sin muestra) antes de puntuar.",
          "El resultado es un abanico de posibilidades: desde pisos en Sevilla con ROI defendible hasta locales o naves si activas filtros avanzados; el foco del escaparate principal es residencial verificado para inversión.",
        ],
        ul: [
          "Oportunidades: ranking nacional con descuento y score.",
          "Chollos: línea de precio bajo para comprar, reformar o alquilar.",
          "Escáner: análisis por polígono o código postal.",
          "Mapa y fichas con enlace al anuncio fuente para pujar con datos.",
        ],
      },
      {
        h2: "Por qué los mejores inmuebles no están en la portada de un portal",
        paragraphs: [
          "Los portales ordenan por relevancia comercial y frescura del anunciante. Nosotros ordenamos por mérito del dato: ¿el precio está por debajo de la valoración del CP con confianza A/B? ¿La renta tiene comparables? ¿El anuncio sigue vivo?",
          "Eso no garantiza que el «mejor» piso sea el más barato en euros absolutos, sino el que mejor combina precio, riesgo y rentabilidad según metodología publicada en /metodologia.",
        ],
      },
      {
        h2: "Cómo entrar en la plataforma y registrarte",
        paragraphs: [
          "Visita radarinversion.com y pulsa «Registro» o empieza desde esta landing. No necesitas tarjeta para el plan Gratis: validas si el escaparate y un escaneo al mes encajan con tu forma de trabajar.",
          "Si ya inviertes con frecuencia, el siguiente paso natural es elegir entre los dos planes de pago (Starter o Plus): mismos datos, más límites de escáner, guardados, alertas e IA.",
        ],
        ul: [
          "Paso 1 — Crear cuenta (email o Google).",
          "Paso 2 — Explorar /oportunidades y guardar favoritos.",
          "Paso 3 — Opcional: suscribirte a Starter o Plus en /precios.",
        ],
      },
      {
        h2: "Dos precios de suscripción (más plan Gratis)",
        paragraphs: [
          "Plan Gratis (0 €): vista previa del escaparate, límites claros en fichas y un escaneo al mes —suficiente para entender el producto.",
          "Plan Starter (29 €/mes): escaparate completo, fichas con score desglosado, 15 escaneos al mes, guardados y alertas —el estándar para invertir con método.",
          "Plan Plus (39 €/mes): para inversión recurrente: escaneos y guardados sin tope práctico, más análisis IA y herramientas avanzadas. Cancelas en cualquier momento desde tu cuenta Stripe.",
        ],
      },
      {
        h2: "Para quién tiene sentido Radar Inversión",
        paragraphs: [
          "Si compras uno o dos pisos al año, si gestionas patrimonio familiar, si eres asesor que necesita shortlist rápida o si vienes de quemarte comparando 400 pestañas sin criterio, la plataforma está pensada para ti.",
          "Si buscas promesas de rentabilidad garantizada o listings off-market exclusivos sin due diligence, no encajamos: mostramos anuncios públicos mejor filtrados y puntuados.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Qué es exactamente Radar Inversión?",
        a: "Software español de búsqueda y ranking de inmuebles para inversión, con valoración, renta estimada y score sobre anuncios activos en múltiples fuentes.",
      },
      {
        q: "¿Cubre toda España?",
        a: "Sí. El escaparate y los escáneres funcionan con inventario geocodificado nacional; la densidad varía por ciudad según fuentes activas.",
      },
      {
        q: "¿Cuál es la diferencia con Fotocasa o Idealista?",
        a: "Ellos publican; nosotros priorizamos y explicamos con datos (descuento verificado, ROI, confianza de renta). Siempre enlazamos al anuncio original.",
      },
      {
        q: "¿Cómo me registro?",
        a: "Desde /registro con email o Google. En menos de dos minutos puedes ver oportunidades reales del plan Gratis.",
      },
      {
        q: "¿Cuánto cuestan los planes de pago?",
        a: "Dos suscripciones mensuales: Starter 29 €/mes y Plus 39 €/mes (IVA según facturación). Plan Gratis 0 €. Detalle en /precios.",
      },
      {
        q: "¿Puedo probar sin tarjeta?",
        a: "Sí. El plan Gratis no pide tarjeta y muestra vista previa real del escaparate.",
      },
      {
        q: "¿Qué incluye el plan Starter frente al Plus?",
        a: "Starter cubre la mayoría de inversores: escaparate completo y escaneos limitados. Plus amplía escaneos, guardados, alertas e IA para cartera activa.",
      },
      {
        q: "¿Hay permanencia?",
        a: "No. Suscripción mensual cancelable desde el panel de usuario.",
      },
      {
        q: "¿Es asesoramiento financiero?",
        a: "No. Información y estimaciones basadas en datos públicos y modelo documentado; tú decides y asumes la operación.",
      },
      {
        q: "¿Dónde leo la metodología del score?",
        a: "En /metodologia y /fuentes-de-datos: pesos, fuentes notariales y reglas de renta.",
      },
    ],
  },
  "mejores-inmuebles-para-invertir-espana": {
    imageStory: [
      {
        title: "Mejor precio no siempre es el número más bajo",
        paragraphs: [
          "Un piso a 60.000 € en un pueblo con vacío estructural puede ser peor que otro a 95.000 € con renta verificable y descuento frente al notariado del CP.",
          "Radar Inversión ordena por score compuesto: precio relativo, rentabilidad bruta/neta orientativa y calidad del dato.",
        ],
        imageId: "bloques-arbolado",
      },
      {
        title: "De la lista nacional a tu shortlist en una tarde",
        paragraphs: [
          "Filtra por precio máximo, ROI mínimo o ciudad. Guarda ocho fichas, comparte con tu socio y programa alertas en Starter/Plus cuando aparezca algo mejor.",
        ],
        imageId: "interior-claro",
      },
    ],
    prose: [
      {
        h2: "Los mejores inmuebles para invertir en España, según datos —no según titulares",
        paragraphs: [
          "Google está lleno de artículos genéricos sobre «las mejores ciudades para invertir». Radar Inversión va un paso más allá: te muestra anuncios concretos hoy, con precio, m², valoración de referencia, renta estimada y enlace al portal para actuar.",
          "Esa es la promesa defendible: los mejores inmuebles a los mejores precios relativos que nuestro motor puede detectar en el inventario actual, no una lista teórica de barrios de moda.",
        ],
      },
      {
        h2: "Qué buscamos cuando decimos «mejor oportunidad»",
        ul: [
          "Descuento frente a valoración del código postal con confianza alta cuando es posible.",
          "Renta estimada con comparables o etiqueta honesta de confianza baja.",
          "ROI bruto y neto orientativo con ITP de la comunidad autónoma del inmueble.",
          "Anuncio fresco: priorizamos lo visto recientemente en fuentes.",
          "Foto y datos mínimos para descartar basura antes de visitar.",
        ],
      },
      {
        h2: "Abanico de inversiones inmobiliarias en un solo producto",
        paragraphs: [
          "Comprar para alquilar tradicional, buscar margen de reforma, cazar chollos por debajo del mercado o ampliar cartera en varias CCAA: el mismo escaparate admite filtros distintos sin cambiar de herramienta.",
          "Pisos de banca, kelificados y portales generalistas compiten en igualdad de condiciones una vez pasan el filtro de calidad del motor v2.",
        ],
      },
      {
        h2: "Radar Inversión: plataforma para no perderse en el ruido",
        paragraphs: [
          "El sector inmobiliario español mueve millones de anuncios al año. La plataforma está diseñada para que inviertas tiempo en analizar diez fichas serias, no en scroll infinito.",
          "Cada tarjeta enlaza a metodología, fuentes y ficha completa (según plan) para que justifiques la oferta ante banco o socio.",
        ],
      },
      {
        h2: "Entra, regístrate y empieza gratis",
        paragraphs: [
          "Crea tu cuenta en /registro. Explora /oportunidades y comprueba si el ranking coincide con tu criterio. El plan Gratis tiene límites transparentes; si necesitas escáner mensual recurrente y alertas, elige Starter (29 €/mes) o Plus (39 €/mes) —dos precios de suscripción para dos niveles de intensidad.",
        ],
      },
      {
        h2: "SEO para humanos: preguntas que la gente busca en Google",
        paragraphs: [
          "«Mejores pisos para invertir», «inmuebles rentables España», «oportunidades inmobiliarias 2026» o «comprar piso bajo mercado» apuntan a la misma necesidad: encontrar activos accionables. Esta landing y el producto responden con listados vivos, no con copy vacío.",
          "Actualizamos la vitrina con jobs diarios; la fecha de los datos aparece en la propia interfaz cuando hay escaparate verificado.",
        ],
      },
      {
        h2: "Ciudades y precios: contexto sin prometer magia",
        paragraphs: [
          "Barcelona, Madrid, Valencia, Málaga, Zaragoza o capitales de provincia media tienen dinámicas distintas de precio por m² y renta. El ranking nacional no sustituye conocer el barrio en persona, pero evita que un piso caro en zona floja compita arriba solo porque «suena» Madrid en el titular.",
        ],
      },
    ],
    faq: [
      {
        q: "¿Dónde están los mejores inmuebles para invertir ahora mismo?",
        a: "En el escaparate /oportunidades, ordenado por score y actualizado con scraping y análisis. La mezcla geográfica cambia cada día.",
      },
      {
        q: "¿Cómo sé si el precio es realmente bueno?",
        a: "Mira descuento verificado y valoración de referencia en la ficha. Un precio bajo sin descuento real puede ser simplemente mercado del barrio.",
      },
      {
        q: "¿Radar Inversión vende pisos?",
        a: "No. Mostramos análisis y enlazamos al anuncio del vendedor o portal origen.",
      },
      {
        q: "¿Necesito pagar para ver oportunidades?",
        a: "No para empezar: plan Gratis con vista previa. Starter y Plus desbloquean profundidad y automatización.",
      },
      {
        q: "¿Cuánto cuesta Starter vs Plus?",
        a: "29 €/mes Starter y 39 €/mes Plus. Comparativa completa en /precios.",
      },
      {
        q: "¿Puedo invertir en varias comunidades autónomas?",
        a: "Sí. Filtros y escáner por CP en cualquier provincia con inventario.",
      },
      {
        q: "¿Incluye pisos de bancos?",
        a: "Sí cuando están en fuentes activas y pasan criterios de listable y análisis.",
      },
      {
        q: "¿Qué rentabilidad es «buena» en 2026?",
        a: "Depende de ciudad, financiación y riesgo. La plataforma muestra ROI orientativo; tú defines umbrales y alertas.",
      },
      {
        q: "¿Cómo registro mi cuenta?",
        a: "Botón Registro o /registro; email o Google.",
      },
      {
        q: "¿Hay app móvil?",
        a: "Web responsive optimizada para móvil y escritorio.",
      },
    ],
  },
};

/** Sustituye FAQ, prose e image story por contenido editorial único por intención. */
export function applyCaptureLandingsEditorial(landings: CaptureLandingConfig[]): void {
  for (const landing of landings) {
    const patch = PATCHES[landing.slug];
    if (!patch) continue;
    landing.prose = patch.prose;
    landing.faq = patch.faq;
    landing.imageStory = patch.imageStory;
  }
}