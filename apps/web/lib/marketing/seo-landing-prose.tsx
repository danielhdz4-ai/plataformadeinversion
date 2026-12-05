/**
 * Prosa larga PR-B (800–1.200 palabras por landing L1–L5).
 */
export function PlatformLandingProse() {
  return (
    <>
      <h2>Por qué otro portal no basta</h2>
      <p>
        Los clasificados ordenan por patrocinio y volumen de clics. Un inversor buy-to-let necesita tres cosas en la
        misma pantalla: precio de anuncio, referencia de mercado defendible y renta que aguante un escenario conservador.
        Radar Inversión no sustituye una tasación ni un asesoramiento personalizado, pero sí te permite descartar el
        90 % del ruido antes de pedir una visita.
      </p>
      <p>
        Nuestro escaparate nacional se actualiza a diario con anuncios activos geocodificados. Eliminamos garajes
        disfrazados de vivienda, precios redondos repetidos en portales y fotos genéricas que maquillan el activo. Lo
        que ves en esta landing es una muestra viva del mismo inventario que alimenta la aplicación: mismas reglas,
        mismos filtros de confianza cuando el launch gate está activo.
      </p>
      <h2>Score explicable frente a «oportunidad» sin método</h2>
      <p>
        Cada tarjeta lleva un score de 0 a 100 con desglose: peso del descuento frente a valoración, ROI bruto y neto
        estimado, antigüedad del anuncio y calidad de la renta. Si la renta solo tiene referencia municipal SERPAVI,
        el dato se etiqueta y el ROI se penaliza en el ranking. Si la valoración tiene confianza C o muestra
        insuficiente, el descuento no sale como verificado en el escaparate público.
      </p>
      <p>
        La metodología está publicada en{" "}
        <a href="/metodologia">metodología</a> y en las fichas privadas enlazamos fuentes: Notariado por código postal,
        Catastro cuando existe referencia y comparables de alquiler recientes cuando la muestra es robusta. No
        prometemos rentabilidades garantizadas ni usamos la palabra «chollo» en copy comercial.
      </p>
      <h2>Flujo típico de un inversor</h2>
      <p>
        Empiezas en el escaparate o en el mapa por zona. Filtras por precio máximo y abres la ficha: valoración
        orientativa, banda de descuento, comparables de alquiler y calculadora con ITP autonómico. Si el piso pasa el
        corte, lo guardas y lanzas un escáner para ver vecinos con mejor ROI o mayor descuento en el mismo radio.
      </p>
      <p>
        En plan Gratis puedes explorar y hacer un escáner al mes. Starter y Plus desbloquean alertas por email,
        exportaciones y análisis con IA con cupo mensual. Todo sin permanencia: puedes cancelar desde el área de
        cuenta cuando quieras.
      </p>
      <h2>Datos oficiales sin postureo</h2>
      <p>
        Cuando decimos «notarial» nos referimos a estadísticas de compraventa agregadas por zona, no a una tasación de
        tu salón concreto. Cuando decimos «descuento verificado», significa que el motor v2 ha pasado controles de
        confianza A o B y que el porcentaje no supera umbrales creíbles para esa muestra. Si un anuncio tiene un título
        espectacular pero datos pobres, baja en el ranking aunque el portal lo promocione.
      </p>
      <h2>Seguridad y límites</h2>
      <p>
        Enlazamos siempre al anuncio original. No intermediamos la compra ni cobramos comisión al vendedor. Los
        números son orientativos: revisa cargas, comunidad, ITE y situación urbanística en visita. La plataforma te
        ayuda a priorizar; la decisión final es tuya y, si lo necesitas, de tus asesores legales y financieros.
      </p>
    </>
  );
}

export function MarketGuideLandingProse() {
  return (
    <>
      <h2>Precio de anuncio ≠ precio de mercado</h2>
      <p>
        Un piso «rebajado 40 %» puede estar simplemente sobrevalorado al publicarse. Para saber si está por debajo del
        mercado hay que contrastar tres capas: precio pedido, valoración de referencia (notariado y comparables de venta
        cuando existen) y coste total de entrada incluyendo impuestos y reforma probable.
      </p>
      <p>
        Radar Inversión calcula una banda de valoración por código postal y refina con comparables de venta recientes.
        El descuento que mostramos en el escaparate público solo lleva sello verificado si la confianza es A o B y el
        porcentaje no supera el techo credibilidad para esa muestra. El resto queda como estimación en ficha privada,
        sin badge de marketing.
      </p>
      <h2>Cómo leer el descuento en la tarjeta</h2>
      <p>
        El porcentaje compara precio de anuncio con valoración media del motor. Si la valoración es débil (confianza C),
        no lo tratamos como oportunidad verificada aunque el número sea llamativo. Preferimos mostrar menos tarjetas
        con criterio que llenar la página con titulares imposibles que luego no resisten una visita.
      </p>
      <p>
        Fíjate también en el ROI neto estimado: incorpora ITP, gastos de cierre y una provisión de vacíos sobre la
        renta. Dos pisos con el mismo descuento nominal pueden tener ROI muy distinto si uno depende de una renta sin
        comparables sólidos.
      </p>
      <h2>Renta: comparables antes que regla del pulgar</h2>
      <p>
        Dividir precio entre un 7–8 % bruto es útil como orden de magnitud, pero no para ranking nacional. Usamos
        alquileres recientes en el entorno (con deduplicación por portal) y, si no hay muestra, referencias SERPAVI
        municipales con confianza media. Eso evita ROI inflados en barrios turísticos o zonas con poca oferta de
        alquiler largo.
      </p>
      <h2>Checklist antes de visitar</h2>
      <ul>
        <li>Confirmar m² útiles y distribución real frente al anuncio.</li>
        <li>Preguntar por derrama, ITE y certificado energético.</li>
        <li>Contrastar renta con otros pisos en la misma calle o portal.</li>
        <li>Revisar cargas y situación registral con gestoría.</li>
        <li>Usar la calculadora con hipoteca real que te ofrezca tu banco.</li>
      </ul>
      <p>
        El mapa y los escáneres te permiten ver si hay competencia mejor en el mismo radio: a veces un descuento menor
        en mejor ubicación rinde más que el titular más agresivo del portal.
      </p>
      <h2>Transparencia</h2>
      <p>
        Publicamos fuentes en <a href="/fuentes-de-datos">fuentes de datos</a> y actualizamos el motor con versiones
        sombra antes de promover a producción. Si algo no cuadra en una ficha concreta, puedes reportarlo desde
        contacto: los casos golden como AS-363 se usan en QA para evitar regresiones.
      </p>
    </>
  );
}

export function BankLandingProse() {
  return (
    <>
      <h2>Servicers, no solo subastas judiciales</h2>
      <p>
        El stock de Hipoges, Solvia, Altamira o Servihabitat suele publicarse en portales convencionales con las mismas
        reglas que un particular. La diferencia está en el tipo de activo, la agilidad de cierre y a veces en el precio
        de salida, pero no implica automáticamente un gran descuento. Por eso aplicamos el mismo motor de valoración y
        renta que al resto del radar.
      </p>
      <p>
        Esta landing agrupa oportunidades detectadas en portales de servicers con foto real, enlace original y score
        explicable. Los carruseles priorizan descuento verificado y ROI neto; si en una provincia hay poco inventario
        bancario, completamos con oportunidades nacionales verificadas para que la página siga siendo útil como guía.
      </p>
      <h2>Qué mirar en un piso de banco</h2>
      <p>
        Revisa estado de ocupación, deudas asociadas y calendario de cierre. Algunos activos se venden en paquete; otros
        admiten oferta vinculante con arras. El descuento frente a valoración que ves en la tarjeta no sustituye la
        due diligence legal: confirma con el comercial del servicer y tu asesor.
      </p>
      <p>
        Comparables de alquiler en la zona siguen siendo la mejor prueba de si el activo encaja en buy-to-let. Si el
        piso solo encaja en reforma y venta, usa el modo flipping de la calculadora y sé conservador con el coste de
        obra.
      </p>
      <h2>Provincias y profundidad</h2>
      <p>
        Las subpáginas por provincia activan el mismo radar filtrado geográficamente. Ampliamos la lista cuando hay
        suficiente inventario verificado; hasta entonces, el hub nacional concentra los mejores ejemplos con datos
        creíbles.
      </p>
      <h2>Relación con la app</h2>
      <p>
        Al registrarte puedes guardar pisos de banco, mezclarlos con oportunidades de particulares y lanzar escáneres en
        el código postal del activo. Las alertas te avisan si entra otro piso del mismo servicer con mejor score.
      </p>
    </>
  );
}

export function CalculatorLandingProse() {
  return (
    <>
      <h2>Para qué sirve esta calculadora</h2>
      <p>
        Estima la rentabilidad neta de un piso en régimen de alquiler a largo plazo con los mismos supuestos que la app:
        ITP autonómico, gastos de compra, hipoteca a 25 años y provisión de gastos operativos. Puedes comparar escenario
        apalancado y sin deuda para ver si el crédito mejora o empeora el cash flow.
      </p>
      <p>
        No es una simulación bancaria ni una oferta de préstamo. Los tipos y comisiones reales dependen de tu perfil.
        Usa la calculadora para ordenar candidatas antes de hablar con la entidad.
      </p>
      <h2>Rentabilidad bruta vs neta</h2>
      <p>
        La bruta divide renta anual entre precio de compra. La neta descuenta vacíos, IBI, comunidad, seguro,
        mantenimiento, impuestos sobre la renta simplificados y la cuota hipotecaria. En mercados tensionados la neta
        es la que manda: una bruta alta con costes altos puede dar cash flow negativo.
      </p>
      <h2>Impuestos de compra</h2>
      <p>
        El ITP varía por comunidad autónoma y tramo de precio. La calculadora aplica las tablas que mantenemos
        actualizadas en código; verifica siempre en la web oficial de tu CCAA antes de firmar arras. Los gastos de
        notaría y registro se modelan como porcentaje sobre precio más un fijo orientativo.
      </p>
      <h2>Después del cálculo</h2>
      <p>
        Si el ROI neto encaja con tu objetivo, busca el piso en el{" "}
        <a href="/app/oportunidades">escaparate</a> o lanza un <a href="/como-funciona">escáner por zona</a> para
        comparar alternativas con mejor descuento verificado. Puedes exportar el escenario en plan Plus.
      </p>
      <h2>Límites</h2>
      <p>
        No incluye reformas grandes, mobilario ni costes de constitución de sociedad. Para alquiler por habitaciones usa
        las fichas Plus con comparables específicos. Los resultados son orientativos y no constituyen asesoramiento
        financiero.
      </p>
    </>
  );
}