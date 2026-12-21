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