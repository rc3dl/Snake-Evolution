# Snake Evolution: auditoría integral y plan de la primera gran evolución

- **Fecha:** 25-12-2026
- **Revisión auditada:** `c60f8e3` (06-12-2026, `main`)
- **Alcance:** solo lectura. No se ha modificado código, recursos, firma, configuración ni Central Brain. Este archivo es lo único nuevo en el repositorio y está sin confirmar (sin commit).

**Cómo leer las etiquetas**

| Etiqueta | Significado |
|---|---|
| **[H]** | Hecho comprobado: ejecutado, medido o leído en el código citado |
| **[I]** | Inferencia razonable a partir de hechos |
| **[R]** | Riesgo por comprobar |
| **[P]** | Propuesta; nada de esto está implementado |

**Sobre las simulaciones.** Las cifras «del bot» salen de ejecutar el motor real en Node, sin pantalla, con un jugador automático y semillas fijas. El bot calcula rutas mejor que una persona, pero no planifica a largo plazo. Sus porcentajes sirven para **comparar configuraciones entre sí**, no para predecir cuánta gente ganará.

---

## A. Resumen ejecutivo

**El juego tiene una base propia que merece la pena conservar.** El motor es estable, separa bien el reloj de la serpiente del reloj del derrumbe, rinde a 60 fps en las pruebas de escritorio y tiene identidad visual. No hace falta reescribirlo ni cambiar de tecnología.

**El problema principal no es la falta de contenido: es que la campaña tiene un muro.** El objetivo de valor se triplica en cada nivel. A partir del nivel 6 exige casi siempre llenar el 25 % del tablero, y las cartas de valor corrientes dejan de ayudar.

| Situación simulada | Victorias |
|---|---|
| Cuenta nueva | 0 de 200 |
| Árbol permanente completo (cuesta decenas de millones de monedas) | 2 de 150 |
| Mismos mapas, objetivo con otra curva y dos fallos corregidos | 95 de 100 |

La palanca es la curva del objetivo, no los mapas ni la fuerza del jugador.

**Riesgos principales**

1. **Dos fallos rompen partidas [H].** «Piel de ceniza» y el «Puntal» de la sala de descanso *aceleran* el derrumbe en lugar de frenarlo. Además, si el derrumbe tapa la única manzana, no aparece otra y el nivel queda imposible.
2. **El progreso puede perderse [H].** Un guardado dañado se sustituye por uno vacío y el original se sobrescribe. No hay copia, exportación ni migraciones.
3. **Pasar del APK actual a uno de producción obligará a desinstalar [H/I].** El APK está firmado con una clave de depuración local. Al desinstalar se pierde el progreso.
4. **GitHub Actions nunca ha generado un APK [H].** La única ejecución falló por un paquete que Google retiró.
5. **La progresión promete cosas que no entrega [H].** El cuarto cofre es inalcanzable: cada cuenta puede obtener 3 de las 8 reliquias.
6. **El repositorio es público [H]**, aunque el encargo y Central Brain lo describen como privado.

**Qué conviene no tocar:** el control directo por giros, la separación de relojes, el renderer Canvas, la serpiente guardián, los gestos táctiles, el `appId` y el funcionamiento sin conexión.

**Recomendación:** una primera actualización centrada en **partidas que se puedan ganar y que sean distintas**: arreglar los bloqueos, rehacer la curva, y después introducir un generador de niveles validado, con semillas y adaptación suave. Skins, música completa, biomas nuevos y ruletas van después o se descartan.

---

## B. Inventario real

| # | Sistema | Estado | Evidencia y módulo | Deuda |
|---|---|---|---|---|
| 1 | Serpiente, giro, crecimiento, valor | Implementado y conectado | `engine.js` 514-614, `stats.js` | Comer con Salto no hace crecer (K-20) |
| 2 | Colisiones, rescate, escudos, muerte | Implementado y conectado | `engine.js` 662, 1200; `shield.js` | Margen de 70 ms, menor que la reacción humana |
| 3 | Manzanas normales y especiales | Implementado parcialmente | `engine.js` 502, 929-1025 | Manzana perdida sin reposición (K-02) |
| 4 | Habilidades activas y pasivas | Implementado y conectado | `engine.js` 1339, `cards.js` | Máximo 2 activas |
| 5 | Cartas, rarezas, maldiciones, sinergias | Implementado parcialmente | `cards.js` 457-492: 27 cartas, 3 malditas | La rareza no influye en la probabilidad (K-21); no hay sinergias explícitas |
| 6 | Fórmulas de acumulación | Implementado y conectado | `stack.js`, `stats.js` | El HUD enseña otro multiplicador (K-19) |
| 7 | Árbol permanente | Implementado y conectado | `tree.js`: 35 nodos comprables, 72 niveles, 6 ramas | Costes desorbitados (K-16); botón mal rotulado (K-08) |
| 8 | Amuletos y consumibles | Implementado parcialmente | `config.js`, `acciones.js` 143-166 | Consumible gratis repetido (K-14); amuleto vacío no persiste (K-22) |
| 9 | Reliquias | Implementado parcialmente | `config.js` `RELICS`: 8 | Solo 3 alcanzables; su efecto no se explica en ningún sitio |
| 10 | Cofres | Implementado parcialmente | `chests.js`: niveles 3, 6 y 10; sin duplicados | El cuarto cofre, de nivel 12, es inalcanzable (K-05) |
| 11 | Ruletas | No existe en el código revisado | Sin coincidencias en `src/` | Ninguna |
| 12 | Skins y cosméticos | No existe en el código revisado | El renderer usa paletas (`renderer.js` 143-206) | Es viable a bajo coste (sección G) |
| 13 | Derrumbe, radar, obstáculos | Implementado parcialmente | `hazard.js`, `radar.js`, `maps.js` | Fórmula invertida (K-01) |
| 14 | Mapas, desafío, dificultad, victoria | Implementado parcialmente | `maps.js`; victoria en `engine.js` 1159 | Mapas fijos. **No existen** generación procedural, semillas ni adaptación |
| 15 | Sala de descanso | Implementado parcialmente | `rest.js`, tras el nivel 5 | El «Puntal» perjudica (K-01) |
| 16 | Economía de partida y permanente | Implementado y conectado | `stats.js`, `acciones.js` | Ver sección E |
| 17 | Registro y resultados | Implementado y conectado | `Log.jsx`; últimas 8 partidas | «Nodos» mezcla niveles con nodos |
| 18 | Guardado | Implementado parcialmente | `save.js` | Sin migraciones ni recuperación (K-04) |
| 19 | Animación y movimiento reducido | Implementado parcialmente | `EscenarioCampamento`, `index.css` | El Canvas de partida no consulta la preferencia |
| 20 | Audio, música, vibración | Vibración: implementada. Audio: no existe | `movil.js` 92 | Sin interruptor de vibración |
| 21 | Eventos, retos, misiones, logros, descargas | No existe en el código revisado | Sin coincidencias | Ninguna |
| 22 | Sin conexión, suspender, reabrir | Implementado parcialmente | Todo va empaquetado; `GameScreen.jsx` 118-136 | Pausa solo en `playing`; cerrar la app pierde la partida |
| 23 | Android | Implementado parcialmente | `configurar-android.cjs` | Solo depuración; versión fija 1 / 1.0 |
| 24 | Actualizador de app o contenido | No existe en el código revisado | Sin llamadas de red | Ninguna |

No se marcó ningún sistema como «No se pudo verificar». Lo que quedó sin probar es su comportamiento en un teléfono físico (sección I).

---

## C. Ciclo de partida

```mermaid
flowchart TD
  A[Abrir app: cargar y sanear guardado] --> B[Campamento]
  B --> C[Árbol, tienda, equipo, cofres]
  C --> B
  B --> D[JUGAR: se descuentan consumibles]
  D --> E[Cuenta atrás 3 s]
  E --> F[Jugando]
  F -->|4 manzanas| G[Elegir carta]
  G --> E
  F -->|valor alcanzado| H[Salida abierta]
  H --> I{Nivel completado}
  I -->|niveles 1-4 y 6-9| J[Transición]
  I -->|nivel 5| K[Sala de descanso]
  K --> J
  J --> E
  I -->|nivel 10| L[Victoria]
  F -->|choque o derrumbe| M[Muerte]
  F -->|abandonar| N[Resultados]
  L --> N
  M --> N
  N --> O[Guardar monedas, récord y registro]
  O --> B
  O -->|jugar de nuevo| D
```

1. **Apertura.** `cargarGuardado` lee una clave de `localStorage` y la sanea.
2. **Campamento.** Muestra monedas, nivel máximo, poder y próximo cofre.
3. **Preparación.** 1 amuleto (2 con árbol), consumibles según ranuras y hasta 3 reliquias.
4. **Inicio.** `prepararPartida` gasta los consumibles **al empezar**. Después, 3 s de cuenta atrás.
5. **Movimiento.** 6 a 8 casillas por segundo según nivel; cada manzana normal suma 1 segmento.
6. **Recolección.** Valor = longitud × valor por segmento. Combo de 25 ticks, hasta ×10. Oferta de cartas cada 4 manzanas.
7. **Presión.** El derrumbe avanza por filas desde un borde. Al alcanzar el valor se abre la salida.
8. **Descanso.** Una vez, tras el nivel 5: carta, mejora, escudo, botín o puntal.
9. **Final.** Se gana al completar el nivel 10. Tocar borde, muro, cuerpo, obstáculo o derrumbe termina la partida si no hay rescate.
10. **Recompensa.** Las monedas se guardan **solo al terminar**. Cerrar la app a mitad las pierde.
11. **Siguiente partida.** Cambian las cartas disponibles, las mejoras y el equipo. Los mapas son los mismos.

**Qué relojes avanzan en cada estado [H]** (medido en el motor)

| Estado | Serpiente | Derrumbe |
|---|---|---|
| Jugando | Sí | Sí |
| Eligiendo carta | No | **Sí** (no mata mientras eliges, pero gana terreno) |
| Cuenta atrás, pausa, transición, descanso, muerte, margen de gracia | No | No |

---

## D. Mapa de arquitectura

```mermaid
flowchart LR
  subgraph UI[Interfaz React]
    H[Home.jsx] --> CA[Campamento]
    H --> GS[GameScreen.jsx]
    H --> RE[Results.jsx]
  end
  subgraph EN[Entrada]
    TE[Teclado]
    GE[gestos.js]
    MO[movil.js: Atrás y vibración]
  end
  subgraph MOTOR[Motor]
    E[engine.js]
    MA[maps.js]
    HZ[hazard.js]
    CR[cards.js]
    ST[stats.js y stack.js]
    RS[rest, radar, shield]
  end
  RD[renderer.js: Canvas 2D]
  subgraph PR[Progreso]
    AC[acciones.js]
    TR[tree.js]
    CH[chests.js]
    SV[save.js: localStorage]
  end
  TE --> E
  GE --> GS
  MO --> GS
  GS --> E
  E --> MA
  E --> HZ
  E --> CR
  E --> ST
  E --> RS
  E --> TR
  E --> RD
  E -->|snapshot, oferta, fin| GS
  GS --> H
  CA --> AC
  H --> AC
  AC --> TR
  AC --> CH
  AC --> SV
```

**Valoración**

- **[H]** El punto de entrada de los mapas es una sola función, `buildLevel(nivel, arena)` (`maps.js`). Devuelve una estructura de datos y el motor no sabe de dónde sale. Es la mejor noticia para el generador: puede sustituirse sin tocar el motor. Lo comprobé jugando niveles generados sobre una copia.
- **[H]** El fondo se guarda en caché por tamaño y paleta, y los muros se dibujan aparte (`renderer.js` 329, 868). Mapas distintos no se mezclan en la caché.
- **[H]** `engine.js` tiene 1.644 líneas y reúne reglas, economía, cartas y datos del HUD. Es deuda, no una urgencia.
- **[H]** Hay `Math.random` directo en 10 puntos de `src/game`. Hay que canalizarlos para tener semillas.
- **[H]** 51 pruebas automáticas, pero ninguna importa el motor, el renderer ni los mapas. ESLint tampoco los revisa.

---

## E. Balance y economía

### E.1 Recursos: origen y gasto

| Categoría | Recurso | Se gana | Se acredita | Se gasta | Al completarlo todo |
|---|---|---|---|---|---|
| Partida | Valor, combo, cartas, escudos, relanzamientos | Manzanas y ofertas | Al instante | En el intento | Se pierde |
| Partida → permanente | Monedas | Manzanas, combo, nivel, tiempo, victoria (500) | En partida; al guardado **solo al terminar** | Sala de descanso; después árbol y tienda | Sin uso |
| Permanente | Árbol y nivel máximo | Monedas y avance | Al instante | No aplica | Fin de la progresión |
| Colección | Reliquias y amuletos | Cofres y tienda | Al reclamar o comprar | No aplica | 3 de 8 reliquias |
| Desbloqueos | 22 nodos de carta | Árbol | Al comprar | No aplica | 27 cartas |
| Cosméticos | No existen | No aplica | No aplica | No aplica | No aplica |

### E.2 El muro del objetivo [H]

El objetivo es `10 × 3^(nivel−1)`, con tope de longitud del 25 % de las casillas libres (`engine.js` 388-395). Segmentos necesarios:

| Nivel | Sin cartas de valor | Con Escamas III | Máximo de valor | Segundos hasta cubrir el tablero |
|---|---|---|---|---|
| 1 | 10 | 4 | 1 | 91 |
| 3 | 30 | 10 | 1 | 91 |
| 5 | **92 (tope)** | 54 | 4 | 103 |
| 6 | **77 (tope)** | **77 (tope)** | 9 | 103 |
| 8 | **100 (tope)** | **100 (tope)** | 61 | 123 |
| 10 | **94 (tope)** | **94 (tope)** | **94 (tope)** | 120 |

Consecuencia: desde el nivel 6 las cartas de valor corrientes pierden su función. En el 10 hace falta un segmento cada 1,3 s sin fallar.

### E.3 Qué dice la simulación [H]

Porcentaje de partidas que supera cada nivel:

| Configuración | n3 | n5 | n6 | n8 | n10 | Monedas (mediana) |
|---|---|---|---|---|---|---|
| Cuenta nueva, cartas al azar | 93 | 35 | 3 | 0 | 0 | 629 |
| Cuenta nueva, cartas elegidas | 99 | 45 | 4 | 0 | 0 | 477 |
| Cuenta nueva, **modo desafío** | 98 | 46 | 20 | 11 | **3** | 791 |
| **Árbol completo**, cartas elegidas | 92 | 53 | 26 | 3 | 1 | 807 |
| Cuenta media buscando Piel de ceniza, motor actual | 81 | **2** | 0 | 0 | 0 | 477 |
| La misma, con la fórmula corregida | 98 | **63** | 19 | 2 | 0 | 630 |

- El derrumbe causa entre el 85 y el 90 % de las muertes.
- **El desafío es más fácil en los niveles altos y paga ×1,5.** El tablero menor reduce el tope de longitud.
- Las partidas duran entre 2,5 y 4,5 minutos. **Solo entre el 53 y el 65 % es jugar**: del 24 al 30 % son cuentas atrás y del 15 al 17 % elegir cartas (suponiendo 2,5 s por elección).

### E.4 Prueba de la palanca [H]

Se cambió solo el objetivo, con K-01 y K-02 corregidos en una copia. La «curva K» pide 10, 15, 20, 26, 32, 38, 45, 52, 60 y 68 segmentos base por nivel.

| Configuración | Victorias |
|---|---|
| Curva actual, 5 % de despistes | 0/80 |
| Curva actual con tope del 18 % | 9/120 |
| Curva actual con tope del 12 % | 68/120 |
| Curva K, mapas actuales | 95/100 |
| Curva K, mapas generados | 97/100 |
| Curva K, mapas generados, 5 % de despistes y cartas al azar | 65/80 |

**No es el balance final.** Con la curva K las cartas de valor comprimen tanto la longitud que los niveles 6 y 10 se resuelven en unos 10 s. Queda corta por arriba. Demuestra que entre «imposible» y «trivial» hay un intervalo amplio donde ajustar con personas reales.

### E.5 Metaprogresión [H]

- El precio sube un 14 % con **cada nivel comprado en cualquier rama** (`tree.js` 587).
- Completar el árbol cuesta entre 13,5 y 60,4 millones según el orden. La «mejora recomendada» lleva al orden más caro.
- Con unas 500 a 1.200 monedas por partida, son miles de partidas. Aun completo, casi no cambia el resultado.
- Siguiendo siempre lo más barato, las 20 primeras compras no desbloquean **ninguna** carta.

**[P]** Coste por nodo y no global, objetivo de unas 40 a 60 partidas para completar el árbol, y prioridad a nodos que abren opciones frente a los que suman porcentajes.

### E.6 El cuarto cofre [H]

- Existen 8 reliquias. Los cofres (niveles 3, 6 y 10) dan **3**, al azar y sin repetir. No hay otra vía.
- «Cofre extra» añade una ranura de **nivel 12**. La campaña termina en 10 y `maxLevel` se limita a 10: es inalcanzable.
- **Cinco reliquias nunca se obtienen en una misma cuenta.** Como se pueden equipar 3, tampoco hay nada que elegir. «Suerte» (5 niveles) apenas aporta.

| Opción | Ventaja | Inconveniente |
|---|---|---|
| Bajar el cuarto cofre a un nivel posible | Mínimo cambio | Quedan 4 reliquias sin obtener |
| **Reliquias por hitos permanentes** (recomendada) | Las 8 alcanzables; objetivos claros; sin azar | Hay que diseñar 5 hitos |
| Reliquias en tienda a precio alto | Muy simple | Solo es acumular monedas |
| Ampliar la campaña a 12 niveles | Da sentido al cofre | Agrava el muro actual |

### E.7 Ruletas y cofres futuros

**[P] No añadir ruletas.** No hay cosméticos que repartir ni monedas sobrantes con sentido, y añadirían azar donde el problema es la falta de elección. Prioridad: hitos de campaña → retos permanentes → tienda de cosméticos con monedas del juego → cofres sin duplicados. La ruleta solo se reconsideraría si existiera un catálogo amplio de cosméticos.

---

## F. Experiencia jugable

### F.1 Controles y legibilidad

| Aspecto | Estado | Valoración |
|---|---|---|
| Latencia | **[H]** El giro se aplica en el siguiente paso: hasta 125-167 ms | Normal en Snake |
| Gestos | **[H]** Umbral de 18 px, giros encadenables sin levantar el dedo | Buena base; el umbral debería ser ajustable |
| Rescate | **[H]** 70 ms (120 ms con árbol; la carta lo multiplica) | Corto: la reacción humana suele superar los 200 ms **[I]** |
| Escritorio | **[H]** Solo teclado; sin mando; perder el foco no pausa | Falta mando y pausa por pérdida de foco |
| Cuerpo y derrumbe | **[H]** Tocar **cualquier** segmento mata | Regla con carácter, pero la causa debe verse |
| Salida cerrada | **[H]** Gris oscuro sobre fondo oscuro, en la esquina | Cuesta localizarla |
| Tablero | **[H]** Muy oscuro; la cuenta atrás tapa a la serpiente | Subir contraste de serpiente y salida |
| Texto | **[H]** Hay textos de 6,4 a 8 px en móvil | Demasiado pequeños |
| Tienda y equipo | **[H]** Los efectos solo salen al pasar el ratón | **Invisibles en un móvil** (K-11) |
| Vibración y movimiento | **[H]** Sin ajustes; el Canvas ignora «reducir movimiento» | Falta pantalla de ajustes |

### F.2 ¿Se sostienen los pilares?

| Hipótesis del encargo | Resultado |
|---|---|
| El cuerpo forma parte del problema | **Se confirma**: estorba, puntúa y puede matarte |
| La ruta importa | **Se confirma a medias**: cambian las manzanas, no el terreno |
| Hay que decidir entre crecer y salir | **No se sostiene hoy**: la salida se abre con un valor fijo y quedarse compensa poco |
| El derrumbe presiona | **Se confirma**, en exceso desde el nivel 5 |
| Las cartas cambian cómo se juega | **Parcial**: muchas son porcentajes y las de valor se anulan arriba |
| El campamento da identidad | **Se confirma**: es lo más distintivo visualmente |

**Pilares propuestos [P]**

1. **Tu cuerpo es tu riqueza y tu obstáculo.** Toda mecánica nueva debe usar la longitud.
2. **Tú conduces.** Nada juega por ti.
3. **El suelo se acaba.** La presión viene del espacio y se ve venir.
4. **Cada partida es un camino distinto.** Terreno, cartas y decisiones, no solo números.
5. **El guardián espera.** El campamento da continuidad, sin obligación diaria.

### F.3 Sistema de niveles actual [H]

- 10 mapas escritos a mano para 20×20 y 10 para 16×16. Los niveles 1 y 2 son iguales: hay **9 tableros distintos de 10** en cada modo.
- Con 50 semillas distintas, el resultado es siempre idéntico. Se empieza siempre en el centro y se sale por una esquina.
- Variación real por nivel: **1**. Lo que cambia son manzanas, cartas y reliquias.
- **[P]** Mantener la campaña de 10 niveles, que ya dura lo adecuado, y añadir retos con semilla. El modo infinito, después, cuando la curva esté validada.

### F.4 Especificación del generador [P, con prototipo probado]

Se construyó un prototipo desechable **fuera del repositorio**. Los niveles se jugaron en el motor real de una copia.

**Construcción**

1. El tablero se divide en bloques de 5×5. Cada bloque recibe un **módulo diseñado a mano** (barra, ele, columnas, macizo, diagonal…).
2. Todo módulo deja libre su anillo exterior, así que entre módulos siempre hay pasillos de 2 casillas.
3. Cada módulo tiene un coste. El nivel reparte un **presupuesto de desafío** entre muros, móviles y temporales. Lo que gasta en móviles no lo gasta en muros: no sube todo a la vez.
4. Se elige simetría (ninguna, espejo o giro), borde del derrumbe, inicio y salida en el lado opuesto.
5. Si el mapa no cumple las reglas, se prueba la siguiente variante de la misma semilla. Tras 30 intentos se usa el mapa actual hecho a mano.

**Presupuesto por nivel (20×20)**

| Nivel | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Presupuesto | 0 | 2 | 6 | 10 | 13 | 16 | 18 | 20 | 23 | 26 |

En 16×16 se usa el 60 %.

**Reglas de validez**

| Regla | Comprobación | Estado en el prototipo |
|---|---|---|
| V1 Espacio | Al menos el 74 % de casillas libres | Probada |
| V2 Conexión | Todas las casillas libres comunicadas | Probada |
| V3 Sin callejones | Cada casilla tiene al menos 2 salidas | Probada |
| V4 Sin cuellos de botella | Ninguna casilla, al taparse, parte el mapa en dos | Probada |
| V5 Anchura | Pasos de 1 casilla: máx. 3 % (niveles 1-3) u 8 % | Probada |
| V6 Inicio seguro | 3×3 libre, 6 casillas por delante, a 7 filas del derrumbe | Probada |
| V7 Salida | A 8 casillas o más; de las últimas en cubrirse | Probada |
| V8 Móviles | Recorrido libre, lejos de inicio y salida | Probada; **falta** prohibir dos en la misma línea |
| V9 Tiempo | El derrumbe tarda más que la estimación para cumplir el objetivo, con margen | Definida, **no probada** |
| V10 Variedad | Menos del 60 % de coincidencia con los 3 últimos mapas | Incluida en las partidas del bot |

**Resultados [H]**

- 20.000 mapas (1.000 semillas × 10 niveles × 2 tamaños): **ninguno agotó los 30 intentos**. La media es de 1 a 2 intentos y el máximo fue 16.
- Generar un mapa tarda unos 0,5 ms (99 %: 3,5 ms o menos) en este servidor. Falta medirlo en un móvil.
- Entre 884 y 1.000 mapas distintos por cada 1.000 semillas. La misma semilla da el mismo mapa.
- El bot gana igual con mapas generados que con los actuales (97 frente a 95 de 100): **el generador añade variedad sin añadir injusticia medible**.
- **La primera versión falló**: a partir del nivel 8, la mitad o más de las semillas se quedaban sin mapa en 20 intentos. Se corrigió permitiendo pocos pasos estrechos y eligiendo el inicio solo entre posiciones válidas. Por eso las pruebas masivas deben existir **antes** de conectar el generador.
- Defecto pendiente: en 64 de 668 mapas con dos móviles, ambos comparten línea.

**Semillas [P]**

- Guardar `{semilla, versión del generador, modo, nivel de adaptación aplicado}` por partida: unos 40 bytes. Las 8 del registro bastan.
- Flujos aleatorios **separados** para mapa, manzanas, cartas y cofres. Así, comer en otro orden no cambia el mapa siguiente.
- Al cambiar el generador se sube su versión. Una semilla antigua se muestra como «de otra versión» en lugar de fingir que reproduce lo mismo.
- Pruebas: propiedades sobre miles de semillas en CI y unas 20 semillas fijas como regresión.

### F.5 Tres niveles generados de ejemplo [H: salida real del prototipo]

Leyenda: `S` inicio, `E` salida, `#` muro, `-` recorrido de un obstáculo móvil. Superación con la curva K y cartas al azar, sin despistes y con un 5 % de despistes.

**Fácil: nivel 2, semilla 1** (presupuesto 2, derrumbe desde abajo)

```text
....E...............
....................
....................
....................
....................
....................
..##................
..##................
.............S......
....................
....................
....................
................##..
................##..
....................
....................
....................
....................
....................
....................
```

- **Justo:** 392 casillas libres, ningún paso estrecho, salida a 17 casillas y 89 s hasta que se cubre. Bot: 58/60 y 54/58.
- **Divertido:** los dos bloques sirven para aprender a rodear con el cuerpo. Las manzanas de abajo pagan más por estar cerca del derrumbe, así que la primera decisión de riesgo aparece sin castigar.

**Medio: nivel 6, semilla 8** (presupuesto 16, simetría de giro, derrumbe desde arriba)

```text
....................
....................
..#...##....#.......
......##............
....................
....................
.###..#.#...........
.###................
.###..#.#......S....
....................
....................
...........#.#..###.
................###.
...........#.#..###.
....................
....................
............##......
.......#....##...#..
....................
......E.............
```

- **Justo:** 362 casillas libres, 4,4 % de pasos estrechos, todos cortos y con otra vuelta posible. 103 s hasta cubrir la salida. Bot: 56/56 y 44/45.
- **Divertido:** los grupos de cuatro columnas dan una elección clara: atravesarlos ahorra camino, pero con una serpiente larga puedes cerrarte el paso. La simetría ayuda a leer el mapa de un vistazo.

**Difícil: nivel 10, semilla 4** (presupuesto 26, dos móviles, derrumbe desde abajo)

```text
....................
.........E...#....#.
.....-###...#.....#.
.....-.....#....###.
..----------------..
.....-..............
.....-###...........
..#..-..#...........
.....-..#...........
.....-.......S......
.....-..............
.....-......#...#.#.
.....-......#.......
.....-......#...#.#.
.....-..............
.....-..............
.#...-............#.
.....-.....###....#.
...#............###.
....................
```

- **Justo:** 366 casillas libres, los recorridos móviles son fijos y visibles, no pasan a menos de 4 casillas del inicio. 115 s hasta cubrir la salida. Bot: 56/56 y 43/43 (de quienes llegan).
- **Divertido:** la salida queda detrás de la línea de un móvil. Hay que cruzar con todo el cuerpo en el momento adecuado: cuanto más te hayas enriquecido, más difícil es salir. Es el pilar 1 convertido en final.
- **Límite:** con la curva K se resuelve en unos 10 s. El mapa funciona; el objetivo necesita otro ajuste.

Que el bot los supere apunta a que son justos. **Que sean divertidos es una hipótesis de diseño** hasta que los jueguen personas.

### F.6 Escalado natural [P]

| Tramo | Se introduce | Ritmo |
|---|---|---|
| 1-2 | Moverse, crecer, salir | Calma |
| 3-4 | Muros y rodeos | Exploración y primera tensión |
| 5 | Combinación de lo aprendido | Pico |
| Descanso | Compras y elección | Respiro |
| 6 | Cuevas, sin elementos móviles nuevos | Reentrada suave |
| 7-8 | Móviles; después temporales | Una novedad por nivel |
| 9 | Mezcla con más recursos | Tensión con recompensa |
| 10 | Final con barrido o móviles | Clímax |

Reglas: una novedad por nivel, nunca dos niveles seguidos en el máximo del presupuesto, y una casilla de recompensa arriesgada por mapa.

### F.7 Director adaptativo [P]

- **Qué mira:** margen al salir (filas entre la serpiente y el derrumbe), rescates y escudos gastados, muerte y nivel, tiempo frente al estimado. **No** usa monedas ni puntuación, porque dependen de las cartas elegidas.
- **Cómo decide:** media suavizada de los 3 últimos niveles. Mueve un valor entre −3 y +3, **un paso por nivel como máximo**, y solo si la tendencia se mantiene.
- **Qué cambia, por orden:** manzanas más o menos accesibles → tipo de módulos → presupuesto (±10 % por paso) → margen de tiempo. La velocidad no se toca.
- **Límites:** solo afecta al nivel **siguiente**. Tras una derrota baja un paso y la siguiente partida empieza más amable. Subir exige dos niveles holgados; bajar, uno malo.
- **No castiga builds:** si el margen es alto por una carta defensiva, no cuenta como holgura.
- **Se desactiva** en retos con semilla. Todo es local.
- **Cómo explicarlo:** ajuste «Dificultad: **Adaptativa** (los caminos se ajustan a cómo te va) / **Fija** / **Relajada**». Relajada es el mismo sistema con límite superior 0; no hay tres balances que mantener. En resultados: «El próximo camino será más tranquilo».

La investigación recomienda prudencia (sección H): adaptar no garantiza más diversión. Se introduce **después** de validar la curva fija y con interruptor.

---

## G. Identidad visual y sonora

### G.1 Arte y rendimiento

**Fortalezas [H]:** la serpiente guardián (37 fotogramas), la paleta noche, verde y oro, y un estilo de píxel coherente.

**Debilidades [H]**

- El tablero es mucho más sobrio que el campamento y no comparte su personalidad. La serpiente que juegas no recuerda al guardián.
- Se usan emojis para cartas y reliquias. Cambian según el sistema y rompen el pixel art.
- La escala del tablero no es entera (de 1,14 a 3,77), así que los píxeles salen de tamaño desigual.
- En PC sobra mucho espacio y los paneles laterales tienen textos diminutos.

| Prueba [H] | Resultado |
|---|---|
| Partida en escritorio | 60 fps; 95 % de fotogramas en 16,8 ms o menos |
| CPU limitada a 1/4 y 1/6 | Sigue a 60 fps; hilo principal al 43 % y 60 % |
| Memoria JS | Unos 6 MB |
| Campamento, primera muestra | 95 % en 33 ms |

Medido en Chromium sin pantalla en un servidor. **No se midieron** teléfonos reales, batería, GPU ni temperatura. En pausa el Canvas sigue dibujando a 60 fps.

**[P]** No crear niveles de calidad todavía: el perfil no lo justifica. Sí dejar de redibujar en pausa y respetar «reducir movimiento».

### G.2 Skins

**[H]** No existe el sistema, pero el renderer lo facilita: la serpiente son dibujos de 8×8 con paletas (`renderer.js` 143-206). Impedimentos concretos: dos colores del lomo escritos a mano (l. 665-666), los de `TunnelTransition.jsx` y una caché sin clave de skin.

**[P] Primera versión:** 6 a 8 paletas, 3 patrones de cuerpo y 2 colas. Guardado: `{poseídas: [], equipada}`. Se desbloquean por hitos o con monedas, sin duplicados ni caducidad, y con vista previa animada. Cada paleta debe superar una prueba de contraste frente a los fondos, la manzana y el derrumbe. El guardián no cambiaría de color en esta versión: su hoja se genera aparte.

### G.3 Audio

**[H]** No hay audio, archivos de sonido, volumen ni infraestructura.

**[P]**

- **Efectos propios sintetizados** con Web Audio, sin librerías: manzana (sube de tono con el combo), oro, cristal, carta, salida abierta, escudo roto, habilidad, nivel superado, muerte, victoria, compra y cofre. **Sin sonido al girar**, para no cansar.
- **Derrumbe:** un retumbar grave que crece al acercarse. Da información útil y siempre acompañada de señal visual.
- **Música adaptativa** en 3 capas de la misma pieza: base, tensión y peligro. Cambios al compás. La sala de descanso usa solo la base filtrada.
- Volumen separado de música y efectos, más silencio. Se activa tras el primer toque (restricción del WebView) y se suspende al salir de la app.
- Material original o con licencia guardada en el repositorio. Presupuesto: 1,5 MB o menos.
- **[R]** Comprobar en un móvil llamadas entrantes, auriculares y convivencia con la música del usuario.

### G.4 Biomas y ambiente [P]

- Pradera y Cuevas ya se distinguen por color y multiplicador. Falta **una regla propia**: en Pradera, hierba alta que oculta manzanas hasta acercarse; en Cuevas, cristales que abren un atajo al pasar.
- Un tercer bioma, solo cuando los dos primeros tengan regla propia.
- **Lluvia, nieve, viento y niebla: descartados como mecánica** por ahora; empeoran la lectura. La ceniza cerca del derrumbe sí informa.
- **Eventos por fecha: descartados.** Dependen del reloj del sistema y crean presión. En su lugar, retos permanentes con semilla.

---

## H. Investigación comparativa

**Límite de esta investigación:** la red de este entorno bloquea Steam, Game Developer, DOI, AAAI y Acta Ludologica. Las referencias de juegos y artículos se consultaron **por resultados de búsqueda, no leyendo las páginas completas**. Lo marcado (†) es conocimiento general sin confirmar. El código de MetroList y la documentación de Android sí se descargaron y se leyeron.

| Principio observado | Experiencia que produce | Encaje con Snake Evolution | Riesgo | Recomendación |
|---|---|---|---|---|
| **Vampire Survivors**: recompensas muy celebradas; el autor venía del [sector del juego de azar](https://pcgamer.com/vampire-survivors-saved-its-creator-from-working-on-mobile-gambling-games) | Alegría clara al abrir un cofre | Celebrar cofres, salida y carta clave | Ruido constante y estética de casino | Adoptar la **celebración**, no el azar |
| **Vampire Survivors**: combinar dos mejoras crea una evolución (†) | Meta dentro de la partida | 4 a 6 parejas de cartas con efecto nuevo | Recetas obligatorias | Adoptar, con la pareja visible en la carta |
| **Brotato**: oleadas cortas con tienda entre ellas (†) | Tensión y respiro | Ya existe nivel + descanso | Demasiadas pausas; hoy ya sobran | Adoptar el **ritmo**: menos interrupciones |
| **Brotato**: [opciones de accesibilidad y mejoras posteriores](https://www.gematsu.com/2025/10/brotato-new-dawn-update-now-available-for-pc-coming-to-consoles-and-mobile-in-one-month) | Más gente termina partidas | Modo Relajado sin penalización | Vaciar de sentido el reto | Adoptar |
| **[20 Minutes Till Dawn](https://store.steampowered.com/app/1966900)**: partidas de 10 a 20 min, más de 50 mejoras, personajes y runas | Builds reconocibles | Amuleto inicial como «estilo» de serpiente | Más contenido que mantener | Simplificar: 3 o 4 inicios distintos |
| **[SNKRX](https://store.steampowered.com/app/915310/SNKRX/)**: la serpiente es una fila de héroes con sinergias de clase ([código MIT](https://github.com/a327ex/SNKRX)) | El cuerpo es la build | Segmentos especiales colocados en el cuerpo | Convertirlo en combate automático | Adoptar solo «el cuerpo importa»; descartar autoataque |
| **[Snake Crush Survivors](https://games-stats.com/steam/game/snake-crush/)**: Snake, match-3 y survivors | El orden del cuerpo es un puzle | Series de color en el cuerpo | Dos juegos a la vez | Posponer; quizá una carta |
| **Spelunky**: [camino solucionable garantizado y plantillas por sala](https://tinysubversions.com/spelunkyGen2/) | Variedad con garantías | Base del generador de F.4 | Plantillas reconocibles | Adoptar |

**Principios del encargo evaluados**

| Principio | Situación actual |
|---|---|
| Recompensas frecuentes sin ruido | Frecuencia correcta (9 a 16 ofertas); cada una interrumpe 3 s |
| Coste de oportunidad | Débil: falta poder rechazar o reservar |
| Sinergias y builds | Débiles |
| Intensidad y respiro | Buen esquema, roto por el muro |
| Metaprogresión que amplía | Hoy sobre todo infla números |
| Sin obligación diaria | Correcto; mantener |
| Causa y efecto claros | Insuficiente: reliquias sin explicar, HUD inexacto |

**Sobre generación y adaptación**

- [Guo, Thawonmas y Ren (2024)](https://www.aminer.org/pub/6603845313fb2c6cf64599e8/rethinking-dynamic-difficulty-adjustment-for-video-game-design) critican depender solo de la teoría del *flow* y proponen partir de los objetivos de cada juego.
- [Robb y Zhang (2022)](https://actaludologica.com/performance-based-dynamic-difficulty-adjustment-and-player-experience-in-a-2d-digital-game-a-controlled-experiment/) no hallaron diferencias significativas de disfrute con dificultad adaptativa en un juego 2D.
- [Polymorph](https://ojs.aaai.org/index.php/AIIDE/article/download/12417/12276/15945) adapta eligiendo los **segmentos siguientes**, no alterando el actual. Es el modelo de F.7.

---

## I. Experiencia multiplataforma: PC y Android

### I.1 Qué significa «nativo» aquí

**[H]** En Android el juego es una **app instalable real** (Capacitor) que ejecuta la web dentro de un WebView. Lo nativo es el contenedor: ventana inmersiva, icono, arranque, vibración, permisos y firma. En PC es **una página web**; no hay paquete de escritorio.

| Cambio | Clasificación |
|---|---|
| Ciclo de vida, Atrás, guardado duradero, instalador de actualizaciones | **Necesario** en Android |
| Mando, pausa al perder el foco, PC instalable como app web | **Necesario** o muy recomendable en PC |
| Orientación bloqueada, respuesta háptica avanzada | Opcional |
| Reescribir en Kotlin, Unity o Godot; motor distinto por plataforma | **Contraproducente**: duplicaría la lógica sin una necesidad medida |

**[P] Arquitectura:** un solo motor y un solo renderer. Una capa fina `plataforma` con implementación web y Android para guardar, vibrar, salir y actualizar. La entrada (teclado, gestos o mando) produce las mismas órdenes.

**[P] Escritorio:** primero **web instalable** (manifiesto y caché sin conexión), la opción más sencilla. Un ejecutable con Tauri o Electron solo si quieres publicarlo en una tienda.

### I.2 Comportamiento comprobado

| Prueba [H] | PC (Chromium) | Móvil (emulado) |
|---|---|---|
| Tablero visible completo | Sí, de 800×900 a 2560×1440 | Sí: 390×844, 360×640, 844×390 y tableta |
| Casilla en pantalla | 18 a 60 px | 18,3 px en 390×844 |
| Errores de consola | Ninguno | Ninguno |
| Pasar a segundo plano jugando | **No pausa** al perder el foco; sí al ocultar la pestaña | Pausa |
| Atrás durante la cuenta atrás | No aplica | **No pausa** |
| Descripción de objetos | Al pasar el ratón | **No se ve** |

### I.3 Matriz de pruebas propuesta [P]

| Área | PC | Android | Automatizable |
|---|---|---|---|
| Motor, economía, generador | Node en CI | El mismo código | Sí |
| Entrada | Teclado, mando | Gestos, dos dedos, pulsación larga | En parte |
| Tamaños | 1024×600, 1080p, 1440p, ventana estrecha | 360×640, 390×844, plegable, tableta, horizontal | Sí |
| Ciclo de vida | Foco, pestaña oculta, cierre | Llamada, bloqueo, Atrás en **cada** estado, proceso eliminado | Parcial; requiere dispositivo |
| Guardado | Dañado, antiguo, espacio lleno | Actualizar encima, borrar datos, desinstalar, restaurar | Lógica sí; Android manual |
| Rendimiento | Chrome, Edge, Firefox | Gama baja (API 24-28), media y alta: 15 min de juego y batería | Manual |
| Versiones | No aplica | Android 7, 10, 12, 14 y 16 | Emulador en parte |

---

## J. Android y distribución

### J.1 Estado real [H]

| Dato | Valor |
|---|---|
| Paquete | `com.snakeevolution.game` |
| Versión | `versionCode 1`, `versionName 1.0` (el `package.json` dice 1.0.0; no están enlazados) |
| SDK | Mínimo 24; compilación y destino 36 |
| Permisos | `INTERNET` y `VIBRATE` |
| Tipo | Depurable; `allowBackup=true`; orientación libre |
| Firma | `CN=Android Debug`, esquema v2, SHA-256 `33:DD:B4:3D:…:E9:9A:5D` |
| Contenido | JS y CSS idénticos byte a byte a los que genera este HEAD |
| APK de producción | **No existe** |
| Releases y artefactos | Ninguno disponible |
| Actions | «Validar la versión móvil»: correcta. «Compilar APK»: **fallida** |

**Por qué falla la compilación.** `android-actions/setup-android@v3` pide por defecto `tools platform-tools`, y Google retiró `tools`. La versión [v4 del action](https://github.com/android-actions/setup-android) ya no lo pide. Arreglo: pasar a v4 o indicar `packages: platform-tools`. **[R]** Gradle nunca llegó a ejecutarse: podría haber más fallos detrás.

`npx cap add android` y `configurar-android.cjs` sí funcionan, y el script puede repetirse sin alterar el resultado. **No se compiló el APK**: aquí no hay SDK de Android.

### J.2 Primera versión de producción [P]

1. **Identificador:** mantener `com.snakeevolution.game` para siempre.
2. **Versión:** única fuente en `package.json`. `versionCode = mayor×10000 + menor×100 + parche`. Una 1.1.0 sería 10100, superior al 1 actual. El script lo escribiría al regenerar `android/`.
3. **Build release:** no depurable, firmado y separado del de depuración, que usaría el sufijo `.debug` para convivir instalado.
4. **Clave:** la generas **tú**, en tu ordenador. Dos copias cifradas en lugares distintos y la contraseña en un gestor. **Si se pierde, no hay recuperación**: nadie podría actualizar sobre lo instalado.
5. **Secretos:** archivo de clave en base64, alias y contraseñas en los secretos de un *environment* de GitHub con aprobación manual. **Nunca en Git**: clave, contraseñas o `keystore.properties`.
6. **CI de release:** al crear la etiqueta `vX.Y.Z` → comprobar versión → pruebas → `npm ci` → compilar → firmar → verificar con `apksigner` → borrador con APK y SHA-256 → publicación manual.

### J.3 Conservar el progreso

| Acción | Efecto en el progreso |
|---|---|
| Actualizar encima, misma firma | Se conserva **[I]**; probarlo antes de publicar |
| Instalar producción sobre el APK de depuración | **Android lo rechaza**: firma distinta |
| Desinstalar o borrar datos | **Se pierde** |
| Copia automática de Android | **[R]** [Auto Backup](https://developer.android.com/identity/data/autobackup) incluye los directorios internos de la app, hasta 25 MB. Probablemente cubre el WebView, pero no se ha verificado |

**[P] Puente para quien ya juega con el APK actual:** una versión intermedia con «Exportar partida», **firmada con la misma clave de depuración de tu ordenador**. Se actualiza encima, se exporta, se desinstala, se instala producción y se importa. Si nadie tiene progreso importante, puede omitirse.

Además, la documentación de [Capacitor Preferences](https://capacitorjs.com/docs/apis/preferences) avisa de que el sistema puede borrar `localStorage`. **[P]** Guardar en Preferences en Android, conservando la lectura del guardado actual.

### J.4 Cambio externo importante: verificación de desarrolladores

**[H]** Según la [guía oficial](https://developer.android.com/developer-verification/guides) (actualizada el 30-11-2026), Android exige que las apps estén registradas por desarrolladores verificados para instalarse en dispositivos certificados. Empezó el 30-09-2026 en Brasil, Indonesia, Singapur y Tailandia, y se extenderá al resto del mundo **en 2027**.

| Vía | Identidad | Alcance |
|---|---|---|
| Completa | Verificación obligatoria | Sin límite |
| Limitada (estudiantes y aficionados) | No | Hasta 50 dispositivos, por invitación |
| Sin registrar | No | Instalación avanzada con avisos adicionales |

El registro vincula el paquete con la clave de firma. Por eso conviene **decidir la vía antes de crear la clave**.

### J.5 Actualizador inspirado en MetroList

Se leyó la lógica de los seis archivos indicados. No se ha copiado código.

| # | Punto | Qué hace MetroList | Para Snake [P] |
|---|---|---|---|
| 1 | Releases | API de GitHub, como mucho una vez por hora, con caché | Botón manual y una comprobación diaria opcional |
| 2 | Versiones | Analiza y compara las tres partes | Igual, y comparar `versionCode` |
| 3 | Filtrado | Descarta borradores y APK con «debug», «unsigned», «test»… | Nombre exacto: `SnakeEvolution.apk` |
| 4 | Tamaño y espacio | Compara con el tamaño anunciado; exige espacio extra | Igual, máximo 50 MB |
| 5 | Descarga | Archivo `.part`, progreso y renombrado al terminar | Igual; sin reanudación |
| 6 | SHA-256 | Usa el *digest* que da la API de GitHub | Igual |
| 7 | Identidad | Compara paquete y certificado con la app instalada | **Imprescindible** |
| 8 | Instalación | `PackageInstaller.Session` | Igual |
| 9 | Confirmación | Abre el aviso del sistema, o notifica si no hay pantalla | Solo con la app abierta |
| 10 | Errores | Abandona sesiones antiguas y borra restos | Igual; permitir reintentar |
| 11 | Estado | Guarda la versión pendiente | Igual, para mostrar «Actualizado» |
| 12 | Nightly | Canal aparte | **Descartado** |

- **Root y Shizuku quedan excluidos.**
- El *digest* llega por el mismo canal que el APK: detecta descargas dañadas, no una cuenta de GitHub comprometida. La protección real es la firma.
- **Confirmación.** La [documentación oficial](https://developer.android.com/reference/android/content/pm/PackageInstaller.SessionParams) permite instalar sin preguntar solo si se cumplen varias condiciones a la vez: solicitarlo, un SDK de destino mínimo según la versión de Android, que la app se actualice a sí misma y el permiso `UPDATE_PACKAGES_WITHOUT_USER_ACTION`. Aun así, hay que estar siempre preparado para `STATUS_PENDING_USER_ACTION`. **No se prometerá instalación silenciosa.**
- Si `canRequestPackageInstalls()` devuelve falso, se explica el motivo y se abre el ajuste del sistema.
- **Implementación:** un plugin local de Capacitor pequeño, con el código nativo en una carpeta versionada que el script copia, porque `android/` se regenera.
- **Dependencia:** consultar releases sin credenciales exige un repositorio **público**. Si haces privado este, haría falta otro público solo para los APK.

### J.6 Contenido independiente

**[P] Posponer.** El código, los estilos y el sprite suman unos 530 kB y el APK 4,4 MB: separar contenido no ahorra nada hoy y añade fallos. Si algún día la música superase unos 20 MB: manifiesto versionado, tamaño máximo, SHA-256, caché, versión mínima de app y vuelta atrás. **Solo datos y recursos, nunca JavaScript remoto.**

---

## K. Hallazgos priorizados

**P0** rompe partidas · **P1** bloquea progreso, publicación o confianza · **P2** daña la experiencia · **P3** mantenimiento.

### P0

**K-01 · «Piel de ceniza» y el «Puntal» de descanso aceleran el derrumbe** [H]
- **Dónde:** `src/game/hazard.js:20`, función `interval`.
- **Causa:** el resultado es *ticks por fila*; más alto es más lento. La fórmula multiplica por `(1 − reducción)` y por `0,85`, así que lo reduce.
- **Prueba:** nivel 1, de 28 a 22/20/18 con ceniza I/II/III y a 24 con el puntal de descanso. Pacto, que anuncia «más rápido», da 22. La carta activa Puntal funciona bien.
- **Jugador:** la carta defensiva lo mata. Con ella, superar el nivel 5 cae del 63 % al 2 %.
- **Solución:** dividir en vez de multiplicar en ambos factores, con una prueba que exija «ceniza nunca acelera».

**K-02 · Manzana tapada sin reposición: nivel imposible** [H]
- **Dónde:** `src/game/engine.js:502`, `advanceHazard`.
- **Reproducción:** dejar que el frente cubra la única manzana normal con la salida cerrada. Tras 200 ticks sigue habiendo 0 manzanas.
- **Jugador:** solo puede esperar a morir. En 30 de 200 partidas simuladas, y en 66 de 200 con Piel de ceniza.
- **Solución:** generar otra manzana normal al perderse la última.

### P1

**K-03 · Muro de dificultad en los niveles 5 y 6** [H]
- **Dónde:** `engine.js:388-395`; `config.js` (`baseTarget`, `targetMult`, `maxLenRatio`).
- **Prueba:** tablas E.2 a E.4. **Jugador:** la campaña no se termina y mejorar no ayuda.
- **Solución:** nueva curva de objetivo validada con simulación y con personas.

**K-04 · Un guardado dañado se borra; no hay versión real** [H]
- **Dónde:** `src/game/save.js:101` (versión fija) y `118-126` (lectura).
- **Prueba:** con JSON truncado, monedas a 0 y el original sobrescrito en el siguiente guardado. Con versión 99, se reescribe como 3 y se descartan los campos desconocidos.
- **Versionado:** la clave dice `_v1`, `CONFIG.version` y `SAVE_VERSION` valen 1 (sin uso) y el objeto escribe siempre 3 sin leer la versión recibida. Hoy no causa un fallo por sí solo, pero **impide migrar**.
- **Solución:** una sola versión, migraciones encadenadas, copia previa y aviso al usuario.

**K-05 · Cuarto cofre inalcanzable; 5 de 8 reliquias fuera de alcance** [H]
- **Dónde:** `src/game/chests.js:8`; `engine.js:1159`; `tree.js:438`.
- **Reproducción:** cuenta con victoria y «Cofre extra»: ranuras 3, 6, 10 y 12; nivel máximo 10.
- **Solución:** opciones en E.6.

**K-06 · CI nunca ha producido un APK** [H]
- **Dónde:** `.github/workflows/android-apk.yml:58`. **Prueba:** ejecución 47699294470, «Failed to find package 'tools'».
- **Solución:** en J.1.

**K-07 · La firma de depuración rompe la continuidad del progreso** [H/I]
- **Dónde:** `app-debug.apk`; no existe configuración de firma de producción.
- **Solución:** exportar e importar antes de la primera versión firmada (J.3).

**K-08 · El botón para mejorar un nodo dice «Requiere Origen»** [H]
- **Dónde:** `src/components/camp/NodeDetail.jsx:87`. Solo muestra «Comprar» si el nodo aún no se tiene.
- **Reproducción:** comprar «Valor base» y volver a abrirlo. Desde el segundo nivel el botón muestra ese texto **aunque funcione**, y el detalle oculta el precio.
- **Jugador:** parece bloqueado y deja de mejorar. **Solución:** decidir el texto por disponibilidad, no por posesión.

**K-09 · Pausa y Atrás no cubren todos los estados** [H]
- **Dónde:** `src/components/game/GameScreen.jsx:121-143`.
- **Reproducción:** pulsar Atrás durante la cuenta atrás: no ocurre nada. **Por lectura:** igual en oferta, descanso y transición; ir a segundo plano ahí tampoco pausa. En la oferta, el derrumbe sigue avanzando.
- **Solución:** una pausa del motor válida en cualquier estado.

**K-10 · Enter en resultados siempre inicia otra partida** [H]
- **Dónde:** `src/components/game/Results.jsx:18-28`.
- **Reproducción:** llevar el foco a «Menú principal» y pulsar Enter. Empieza otra partida **y gasta consumibles**.
- **Solución:** quitar el listener global; el botón ya recibe el foco.

**K-11 · Los efectos de los objetos no se ven en el móvil** [H]
- **Dónde:** `CampShop.jsx:15,40`; `EquipmentPanel.jsx:35,76,102`. Solo existen como `title`.
- Las **reliquias no se explican en ninguna plataforma**: su `title` es su propio nombre y no tienen descripción en `config.js`.
- **Solución:** texto visible al tocar, y descripciones para las 8.

**K-12 · El motor no tiene pruebas ni lint** [H]
- **Dónde:** `eslint.config.js` (solo `components` y `pages`), `pruebas/`.
- **Efecto:** K-01 y K-02 pasaron con todo en verde. **Solución:** ampliar el lint y añadir pruebas del motor sin pantalla.

**K-13 · Un cuarto de la partida son cuentas atrás** [H]
- **Dónde:** `engine.js:1317`, `1401`. 3 s tras **cada** carta.
- **Solución:** 3 s solo al empezar nivel; tras una carta, 0,8 s o reanudar con el primer giro.

### P2

| ID | Hallazgo [H] | Archivo | Reproducción | Solución |
|---|---|---|---|---|
| K-14 | Consumible infinito: con 1 unidad se usa en todas las partidas hasta reabrir | `acciones.js:143-166` | 4 partidas seguidas con 1 pócima | Vaciar la ranura al llegar a 0 |
| K-15 | El desafío es más fácil arriba y paga ×1,5 | `config.js`, `engine.js:391` | Tabla E.3 | Rebalancear con la nueva curva |
| K-16 | Árbol de 13 a 60 millones con poco efecto | `tree.js:587` | E.5 | Coste por nodo |
| K-17 | Sin monedas para nada, recomienda «Origen · faltan 0» con el botón apagado | `tree.js:658-666` | Terminar la primera partida con 0 monedas | Excluir la raíz |
| K-18 | Los segundos del derrumbe son erróneos | `HazardBar.jsx:11` | Nivel 1 enseña 5 s y son 4,0; nivel 10 enseña 5 y son 5,4 | Dividir por `refTps` |
| K-19 | El HUD enseña ×5,63 y se aplica ×3,75 (cueva + desafío + botín) | `engine.js:1590` | Combinar los tres | Usar la misma fórmula |
| K-20 | Una manzana comida con Salto no alarga | `engine.js:739` | Saltar sobre una manzana: 3 → 3 | Mover el crecimiento a `eatApple` |
| K-21 | La rareza no afecta: común, rara y épica salen igual (0,100) | `cards.js:457-492` | Miles de ofertas | Pesos, o quitar la etiqueta |
| K-22 | Quitar el amuleto no se conserva: vuelve «Semilla» | `save.js:105` | Quitar y reabrir | Permitir `null` |
| K-23 | La carta elegida se pierde si la 4.ª manzana está en la salida abierta | `engine.js:601-606` | Colocar la manzana en la salida | Resolver la oferta antes de la transición |
| K-24 | Relanzar con Brújula pasa de 4 a 3 opciones | `engine.js:1324` | Equipar Brújula y relanzar | Usar `offerSize()` |
| K-25 | «Ver árbol completo» abre el campamento, no el árbol | `Home.jsx:101` | Pulsar en resultados | Abrir esa sección |
| K-26 | Cerrar la app a mitad pierde partida, monedas y consumibles | `acciones.js:176` | Cerrar en el nivel 3 | Guardar monedas al superar cada nivel |
| K-27 | En PC, perder el foco no pausa | `GameScreen.jsx:125-136` | Cambiar de ventana | Escuchar `blur` |
| K-28 | Textos falsos: «w ×2 en cada nivel», «tres ramas» (son 6), «flecha» del radar, relanzamientos «1+nivel», nodos «x/36» | `Help.jsx:11`, `NodeDetail.jsx:82`, `cards.js:244`, `tree.js:421`, `Log.jsx:31` | Lectura y juego | Corregir textos |
| K-29 | Un fallo al guardar solo avisa en la consola | `save.js:128-134` | Lectura | Aviso visible |

### P3

| ID | Hallazgo [H] | Solución |
|---|---|---|
| K-30 | README: habla de cruceta (no existe), carpeta `I.P.T.CH-main`, `public/` y ausencia de lockfile (existe). `README-MOBILE.md` es el correcto | Actualizar README |
| K-31 | `app-debug.apk` (4,3 MB) ocupa la mayor parte del repositorio. El registro de cambios dice que se eliminó, pero está | Dejar de versionarlo cuando CI funcione, **con tu permiso** |
| K-32 | CI usa `npm install` y no `npm ci` | Cambiarlo |
| K-33 | Los generadores Python requieren Pillow y NumPy sin versión fijada | `requirements.txt` |
| K-34 | Consola de depuración activa y pantalla siempre encendida también en menús | Limitar a desarrollo y a partida |
| K-35 | Código sin uso: `reiniciarGuardado`, `SAVE_VERSION`, `branchNodes`, `levelLabel`, restos de plantilla | Limpiar en una fase propia |
| K-36 | `npm audit`: 1 aviso alto (`tar`) y 1 bajo, de herramientas de desarrollo | Actualizar; no viajan en el juego |
| K-37 | Sin licencia y repositorio público | Decisión D1 |

### Cobertura de los riesgos del §18

| Riesgo indicado | Resultado |
|---|---|
| Cofre de nivel 12 | Confirmado: K-05 |
| Enter en resultados | Confirmado: K-10 |
| «Ver árbol completo» | Confirmado: K-25 |
| Atrás y pausa por estado | Confirmado: K-09 (cuenta atrás ejecutada; resto por lectura) |
| Documentación de controles contradictoria | Confirmado: K-30 |
| README sobre ZIP y lockfile | Confirmado: K-30 |
| Alcance de ESLint | Confirmado: K-12 |
| Alcance de las pruebas | Confirmado: K-12 |
| Versionado del guardado | Confirmado como deuda: K-04 |
| APK en la raíz | Confirmado: K-31 |
| Solo APK de depuración | Confirmado, y ni ese se genera: K-06 |
| Dependencias Python | Confirmado: K-33 |

### Comprobaciones ejecutadas (sobre una copia, Node 22.24)

| Comando | Resultado |
|---|---|
| `npm ci` | Correcto |
| `npm run lint` | Correcto, pero no cubre el motor |
| `npm run probar` | 51 de 51 |
| `npm run build` | Correcto: JS 290 kB (92,7 comprimido), CSS 87 kB |
| Proyecto Android | Se genera; **no se compiló** por falta de SDK |
| Navegador | Chromium en PC y móvil emulado |
| Dispositivo físico, Firefox, Safari, mando | **No probado** |

---

## L. Visión de la primera gran actualización

**Nombre provisional: «Caminos vivos».**

> Abres el juego y el guardián despierta. Tocas JUGAR y a los tres segundos te mueves. La pradera no es la de ayer: hoy el suelo se hunde por la izquierda y hay dos columnas junto a las mejores manzanas. Decides rodearlas. Eliges Cola larga; la carta te avisa de que con Banquete forma pareja.
>
> En el nivel 4 sales por los pelos, con el derrumbe a dos filas. El siguiente camino es algo más abierto: no lo notas como un regalo, solo respiras. Descansas, compras un puntal que ahora sí sostiene el techo y entras en las cuevas.
>
> Mueres en el 8. La pantalla lo dice claro: «el derrumbe alcanzó tu cola». Has desbloqueado Eslabones de oro y te faltan dos salidas ajustadas para la reliquia Reloj de arena. Repites la misma semilla para vengarte, o tocas JUGAR y es otro camino.

- **Qué ve:** mapas distintos, causa de la muerte y efecto de cada objeto.
- **Qué decide:** ruta segura o rentable, carta suelta o pareja, salir ya o arriesgar.
- **Cómo progresa:** cartas nuevas pronto y reliquias por hitos.
- **Por qué vuelve:** porque la partida siguiente será diferente y cree que puede ganar.

---

## M. Plan de implementación

```mermaid
flowchart LR
  F0[F0 Red de seguridad] --> F1[F1 Bloqueos]
  F1 --> F2[F2 Guardado]
  F1 --> F3[F3 Curva y ritmo]
  F2 --> F6[F6 Android firmado]
  F3 --> F4[F4 Generador y semillas]
  F4 --> F5[F5 Adaptación y retos]
  F5 --> F7[F7 Audio y skins]
  F6 --> F8[F8 Actualizador]
```

| Fase | Alcance | Esfuerzo | Riesgo | Criterios de aceptación |
|---|---|---|---|---|
| **F0 Red de seguridad** | Pruebas del motor sin pantalla, lint en `src/game` y `src/lib`, `npm ci`, arreglo de la compilación del APK | Pequeño | Bajo | Las pruebas de K-01 y K-02 **fallan** antes del arreglo; CI entrega un APK de depuración |
| **F1 Bloqueos** | K-01, K-02, K-08 a K-11, K-14, K-17 a K-25, K-27, K-28 | Medio | Bajo | Una prueba por fallo; Atrás y segundo plano pausan en todos los estados |
| **F2 Guardado** | K-04, K-26, K-29, versión única, copia previa, exportar e importar | Medio | Medio | Guardados v1, v3, dañados y futuros no pierden datos; exportar e importar da el mismo resultado |
| **F3 Curva y ritmo** | K-03, K-05, K-13, K-15, K-16 | Medio | **Alto en diseño** | Ningún nivel hace caer más de 25 puntos el avance del bot; 75 % o más del tiempo jugando; **5 personas o más** juegan y describen por qué murieron |
| **F4 Generador y semillas** | Azar por flujos, módulos, reglas V1-V10, mapa de reserva, semilla en el registro | Grande | Medio | 10.000 semillas por modo sin violar reglas; 20 semillas fijas; interruptor para volver a los mapas actuales |
| **F5 Adaptación y retos** | Director, modos Adaptativa/Fija/Relajada, retos con semilla | Medio | Medio | Nunca más de un paso por nivel; nulo en retos; prueba con personas, con y sin él |
| **F6 Android firmado** | Versión enlazada, firma, release en borrador, prueba de actualización | Medio | **Alto si se pierde la clave** | 1.1.0 → 1.1.1 encima conserva el progreso en 2 móviles reales |
| **F7 Audio y skins** | Efectos, ajustes de volumen, primeras paletas | Medio | Bajo | Silencio y suspensión correctos; contraste validado |
| **F8 Actualizador** | Plugin nativo descrito en J.5 | Grande | Medio | Rechaza APK alterado, de otra firma, incompleto o sin espacio; cancelar no deja restos |

**Dependencias clave:** F0 antes que nada. F2 antes de F6. F3 antes de F4 y F5: adaptar o generar sobre una curva rota escondería el problema.

**Entregas sugeridas**

- **1.1 «Cimientos»:** F0 a F3 y F6.
- **1.2 «Caminos vivos»:** F4 y F5. Es la gran actualización.
- **1.3:** F7 y F8.

Todo esto son propuestas; ninguna tarea está aprobada.

**Descartar, posponer o simplificar**

| Descartar | Posponer | Simplificar |
|---|---|---|
| Ruletas; eventos por fecha; meteorología como mecánica; Root/Shizuku; canal nightly; JavaScript remoto; reescritura o cambio de renderer | Modo infinito; tercer bioma; contenido descargable; ejecutable de PC; segmentos especiales tipo SNKRX | Dificultades: una sola con límites; skins: paletas; música: 3 capas; personajes: 3 o 4 inicios |

---

## N. Decisiones pendientes del usuario

| # | Decisión | Por qué bloquea | Recomendación |
|---|---|---|---|
| D1 | ¿Repositorio público o privado? | Ahora es público y sin licencia. El actualizador necesita un lugar público para los APK | Si lo querías privado, hazlo ya y usa otro repositorio público solo para APK |
| D2 | ¿Distribución Android completa o limitada a 50 dispositivos? | La verificación llega en 2027 y vincula la clave | Limitada si es para amigos; completa si quieres publicarlo |
| D3 | ¿Alguien tiene progreso importante en el APK actual? | Decide si hace falta la versión puente | Si solo eres tú y no te importa, omitirla |
| D4 | ¿Apruebas cambiar dificultad y precios del árbol? | Altera la experiencia de cuentas existentes | Sí, conservando compras y devolviendo la diferencia en monedas |
| D5 | ¿Cómo se consiguen las 5 reliquias restantes? | Define la economía de F3 | Hitos permanentes |

---

## O. Skills y herramientas utilizadas

**Skills instaladas: ninguna.** Se buscaron skills de diseño de juegos, generación procedural, Canvas, Capacitor/Android y accesibilidad en el catálogo de la cuenta. Solo aparecieron dos, ya activas y de diseño de interfaz general.

| Skill revisada | Decisión | Motivo |
|---|---|---|
| `apple-design`, `emil-design-eng` | Descartadas | Estilo de interfaz ajeno al pixel art |
| `mobile-native`, `gestures`, `animation-performance` | No usadas; útiles en F1 y F5 | Orientadas a implementar |
| `design:accessibility-review` | No usada; útil en F1 | La revisión se hizo con medidas directas |

La valoración de estas skills se basa en su descripción; no se cargaron. No se usaron subagentes.

| Herramienta | Uso real |
|---|---|
| Node 22.24 y esbuild | Motor real sin pantalla: más de 3.000 partidas |
| Playwright y Chromium | PC y móvil emulado, capturas y rendimiento |
| API de GitHub | Actions, releases y visibilidad |
| Python | Lectura de la firma y del manifiesto del APK |
| JDK 21 | Presente; **sin SDK de Android, adb ni emulador** |
| Pillow 13 y NumPy 2.5 | Presentes; generadores **no ejecutados** |
| Búsqueda web | Solo resultados, salvo Android y GitHub, leídos directamente |

---

## P. Qué registrar en Central Brain

**No se ha escrito nada.** Cambios propuestos, a la espera de tu permiso:

**`PROJECTS/SNAKE-EVOLUTION/PROJECT.md`**
- Visibilidad: **público** (comprobado el 25-12-2026), en lugar de «privado».
- Controles: gestos, sin cruceta. Código auditado en `c60f8e3`.
- Python: genera la hoja de 37 fotogramas del guardián y los iconos de Android; necesita Pillow y NumPy.
- Android: solo depuración; CI fallida por `setup-android@v3`; sin clave de producción.
- Riesgos: muro en los niveles 5-6, guardado sin migraciones, cambio de firma.
- `I.P.T.CH-main` es un resto del nombre de carpeta del README.

**`CONTINUITY/OPEN-WORK.md`**
- Cerrar «revisar código» y «documentar Python».
- Añadir las decisiones D1 a D5 y «pendiente de autorización para F0».
- Mantener «actualizar remotos locales tras el renombrado» y «verificar en Android real».

**`ACTIVITY/RECENT-CHANGES.md`**
- 25-12-2026: auditoría integral de Snake Evolution, sin cambios de código. Informe en `docs/auditorias/2026-12-25-auditoria-integral.md`.

---

## Cierre

### 1. Primera gran actualización recomendada

**«Caminos vivos»**: niveles generados con reglas, semillas y adaptación suave, sobre una curva que se pueda ganar.

Para no poner en riesgo el motor:
- El generador sustituye solo a `buildLevel` y devuelve la misma estructura. Ya se comprobó que el motor lo acepta sin cambios.
- Los mapas actuales quedan como reserva y como interruptor de vuelta atrás.
- Las pruebas masivas llegan antes que la conexión al juego.
- La adaptación entra la última, limitada, desactivable y sin efecto en los retos.

### 2. Cinco problemas que resolver antes de añadir contenido

1. Piel de ceniza y Puntal, que aceleran el derrumbe (K-01).
2. La manzana perdida que deja el nivel imposible (K-02).
3. El muro del objetivo en los niveles 5 y 6 (K-03).
4. El guardado sin recuperación ni migraciones (K-04).
5. El motor sin pruebas, que dejó pasar los anteriores (K-12).

### 3. Cinco mejoras con mejor relación impacto, riesgo y esfuerzo

1. Corregir la fórmula del derrumbe: muy pocas líneas, y rescata una carta y una compra.
2. Reponer la manzana perdida.
3. Acortar la cuenta atrás tras cada carta: devuelve hasta una cuarta parte de la partida.
4. Mostrar en pantalla qué hace cada objeto y reliquia.
5. Arreglar el botón «Requiere Origen» y el Enter de resultados.

### 4. Ejecución por fases para Claude Code

F0 → F1 → F2 y F3 → F6 (entrega 1.1) → F4 → F5 (entrega 1.2) → F7 y F8 (entrega 1.3). Cada fase, en su propia rama, con sus pruebas y tu revisión antes de la siguiente.

### 5. Decisiones que requieren tu aprobación

D1 a D5 (sección N), y la autorización para empezar F0.

**La auditoría termina aquí. No se implementará nada sin autorización expresa.**
