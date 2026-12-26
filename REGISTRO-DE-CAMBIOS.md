# Versión 1.2.1 — Sin tirones (26-12-2026)

**Nuevo**
- Cada criatura tiene su propia guardiana en el campamento: cambia al ponértela en el Vestidor.
- El aviso de versión nueva enseña la lista de cambios, y Ajustes la pone lo primero.

**Corregido**
- La serpiente daba tirones en el teléfono: se perdía uno de cada tres dibujos.
- Con Freno o Túnel se la veía retroceder.
- Tras un giro a tiempo se quedaba parada; ahora gira en el acto.

---

# Versión 1.2.0 — Hondón (26-12-2026)

**Nuevo**
- Hondón, el topo gigante que guarda el paso tras el nivel 5, y sus topillos.
- Cinco lugares con suelo, luz, música y sonidos propios. Efectos para cada acción.
- Linajes, brasas, más hitos y una meta siempre a la vista.
- Vestidor con nueve criaturas y catorce obras para el campamento, sin ventaja.
- La pausa, el informe y la Ayuda explican cartas y linajes.

**Cambia**
- El tablero se amplía siempre por un número entero: todos los píxeles miden igual.
- Abandonar una partida se confirma.

**Corregido**
- Levantar el dedo tras la pausa larga podía abandonar la partida.
- Dos toques al morir saltaban el informe.
- Cerrar el juego mientras se celebraba la victoria la perdía.
- El marcador se partía en pantallas de 360 px. Con el teléfono tumbado faltaban botones a la vista.
- Espacio no pulsaba los botones de la pausa ni de las cartas.

Detalle y medidas: [docs/evolucion](docs/evolucion/00-estado-y-baseline.md).

---

# Versión 1.1.0 — Caminos vivos (25-12-2026)

**Nuevo**
- Mapas distintos en cada partida, con semilla para repetirlos o compartirlos.
- Dificultad adaptativa, fija o relajada.
- Seis retos permanentes, cinco hitos con reliquia y seis aspectos de color.
- Música y efectos de sonido, con volúmenes y silencio.
- Hoja de Ajustes: sonido, vibración, sensibilidad, animaciones, dificultad y caminos.
- Copiar y recuperar la partida como texto, también entre PC y Android.
- Serpiente guardiana rediseñada y 84 iconos pixel propios: ya no hay emojis.
- Aspecto nuevo en todas las pantallas: [sistema visual](docs/diseno/SISTEMA-VISUAL.md).
- En PC el tablero ocupa todo el alto y las cartas se eligen también con las teclas 1 a 4.
- El juego se actualiza desde GitHub Releases, con permiso del jugador.

**Cambia**
- Las monedas se muestran completas hasta 100.000 y las cartas hablan de «pasos», no de «ticks».
- Curva de dificultad y precios del árbol. Lo comprado se conserva y la diferencia se
  devuelve en monedas.
- Una carta cada 5 manzanas y cuentas atrás más cortas.
- Los cofres dicen lo que dan. Cinco reliquias pasan a conseguirse con hitos.
- Los resultados explican de qué moriste.
- En la sala de descanso se ve qué es cada objeto y cuánto cuesta.

**Corregido**
- En Android, Atrás podía cerrar el juego en plena partida.
- Varias letras y cifras se confundían entre sí.
- El tablero parpadeaba en negro al aparecer un aviso.
- Una partida interrumpida se perdía entera.
- La pantalla no se apagaba nunca, tampoco en los menús.
- Fallos del motor detallados en el commit `23e8c77`.

Estado y pendientes: [docs/REQUISITOS.md](docs/REQUISITOS.md).

---

# Registro de cambios — Rediseño del campamento y depuración

Fecha: 29-11-2026. Copia de seguridad del estado anterior: el ZIP original
(`Snake-Evolution-HUD-Vampire-Style.zip`) no se ha tocado.

## 1. Qué se hizo

**Rediseño visual**
- Campamento nuevo: escena nocturna con ruinas, luna, dos braseros, brasas y la
  serpiente sobre una plataforma de piedra. Cabecera con monedas, título,
  nivel máximo, poder y progreso hacia el próximo cofre.
- Navegación con iconos pixel art (Árbol, Tienda, Equipo, Cofres, Registro,
  Ayuda). Las cuatro primeras abren una hoja sobre la escena; los puntos
  rojos avisan de que hay algo que comprar o reclamar.
- Adaptado a escritorio, móvil vertical y móvil horizontal.

**Serpiente en pixel art con animación real**
- `serpiente-guardian.png` (imagen fija) ya no se usa: se eliminó.
- Spritesheet propio generado por `herramientas/generar_serpiente.py`:
  37 fotogramas de 160 × 160, 24 colores, sin semitransparencias; mismo modelo
  anatómico en todos los fotogramas.
- Clips: idle, parpadeo, amenaza, siseo, cola, ataque y regreso.
- `ControladorAnimacion` (clips, estados, transiciones, eventos) independiente
  de React, y `SecuenciaJugar` (guion de JUGAR).

**Depuración**
- Reglas de progresión sacadas de `Home.jsx` a `game/acciones.js` (funciones
  puras, comprobadas contra la lógica original).
- Eliminado código sin uso y CSS duplicado/contradictorio (ver sección 3).
- Funciones de guardado renombradas a español. **No** se renombró ninguna
  clave del guardado, así que los progresos existentes siguen cargando.

## 2. Estructura nueva

```
herramientas/generar_serpiente.py
pruebas/                         controladorAnimacion, secuenciaJugar, acciones (+ referencia/homeOriginal.js)
src/animacion/                   controladorAnimacion.js, secuenciaJugar.js
src/assets/sprites/              serpiente-guardian.png / .json
src/estilos/campamento.css
src/components/camp/             PantallaCampamento, SerpienteGuardian, EscenarioCampamento,
                                 BarraEstado, BarraNavegacion, HojaSeccion
src/components/ui/               IconoPixel.jsx, iconosPixel.js
src/game/acciones.js
```

## 3. Archivos

**Creados:** los de la estructura anterior, más `REGISTRO-DE-CAMBIOS.md`.

**Modificados**
- `src/pages/Home.jsx` — reescrito sobre `acciones.js`; nombres en español.
- `src/main.jsx` — importa `estilos/campamento.css`.
- `src/App.jsx` — sin router.
- `src/index.css` — retiradas 69 reglas/animaciones del campamento antiguo
  (había un bloque «cinematográfico» que sobrescribía al original).
- `src/game/save.js` — `loadSave→cargarGuardado`, `writeSave→guardarProgreso`,
  `resetSave→reiniciarGuardado`, `defaultSave→guardadoPorDefecto`,
  `slotCount→numeroRanurasConsumibles`, `amuletSlots→numeroRanurasAmuleto`.
- `src/components/camp/EquipmentPanel.jsx`, `ChestSlots.jsx` — se quitó el
  título interno (ahora lo muestra la hoja); el primero usa los nombres nuevos.
- `package.json` — scripts `probar` y `sprites`; dependencias retiradas:
  `react-router-dom`, `clsx`, `tailwind-merge` (solo las usaban código muerto
  y la ruta única). **Hay que ejecutar `npm install`.**
- `README.md` — estructura, animación, scripts y lista de comprobación.

**Eliminados** (se comprobó antes que nada los importaba)
`CampScreen.jsx`, `CampStatus.jsx`, `CampSnake.jsx` (sustituidos),
`ui/PixelUI.jsx` (sustituido por `IconoPixel`), `ui/ScrollToTop.jsx`,
`hooks/use-size.jsx`, `hooks/use-mobile.jsx`, `lib/authReturnTo.js`,
`lib/utils.js`, `public/images/serpiente-guardian.png`.

## 4. Cambios de comportamiento (intencionados)
1. El campamento ya no muestra árbol, tienda, equipo y cofres a la vez: se
   abren desde la barra de iconos (lo pide el nuevo diseño). Las pantallas
   Registro y Ayuda se mantienen.
2. **Enter** inicia la partida solo si no hay una hoja abierta ni un botón
   enfocado. Antes, Enter sobre un botón lo activaba *y* arrancaba la partida.
3. JUGAR ahora tarda ~1,8 s (secuencia). Cualquier tecla o clic la acelera.
4. Al quitar el router, la app ya no mostrará «404» si se aloja en una
   subcarpeta.

## 5. Funcionalidades verificadas (ejecutadas de verdad)
- **Empaquetado con esbuild** de todo el código: sin errores de sintaxis ni
  importaciones rotas.
- **36 pruebas automáticas** (`npm run probar`), todas correctas:
  - Controlador: coherencia clips↔estados↔hoja, bucle de reposo, impacto una
    sola vez, estados que se mantienen, variaciones, estado desconocido, pausa,
    saltos de tiempo grandes.
  - Secuencia: orden de fases, dura < 2,5 s, no se duplica, saltar, reducir
    movimiento, cancelar.
  - Acciones: comparación con la lógica original de `Home.jsx` en 5 guardados
    distintos y todos los ids de amuletos, consumibles, nodos del árbol y
    cofres (resultados idénticos); ida y vuelta de guardado; guardado corrupto.
- **Chromium** (sin errores ni avisos en consola en ninguna ejecución):
  - Campamento en 1280×720, 390×844 (táctil) y 844×390.
  - JUGAR: fases amenaza → siseo → embestida → impacto → transición, partida
    iniciada una sola vez (también con doble pulsación).
  - Comprar en la tienda, abrir un cofre y persistencia tras recargar
    (servido por HTTP).
  - Hojas de árbol, tienda y equipo; Escape las cierra; avisos de novedad.
  - Enter con botón enfocado / sin foco; pantalla de Registro.
  - Cruceta táctil visible y sin errores al tocarla.
- Spritesheet: 24 colores, alfa solo 0/255, ningún fotograma toca el borde.

## 6. Lo que NO se pudo comprobar
- `npm install`, `npm run build` (Vite), `npm run lint` y la APK: no hay red
  en el entorno de trabajo. La prueba se hizo con esbuild, un sustituto de
  `lucide-react` (los iconos de interfaz, p. ej. la X, salían como cuadrados),
  Tailwind 4 en lugar de la 3 y sin las fuentes. **Hay que hacer
  `npm install && npm run build` y mirar el campamento con las fuentes reales.**
- Pruebas en un teléfono real.
- Que la cruceta *cambie la dirección*: se comprobó que los toques no dan
  errores, no el efecto sobre la serpiente de la partida.
- Las mecánicas de la partida (mapas, cartas, combos, obstáculos…). El motor
  y el renderizado **no se modificaron**, pero no se ejecutaron más allá de
  arrancar una partida.
- React: el proyecto declara la 18; la prueba usó la 19.

## 7. Pendientes y hallazgos de la auditoría
1. `game/engine.js` (1631 líneas) y `game/renderer.js` (865) no se
   simplificaron: no existen pruebas del motor y refactorizarlo sin ellas
   rompería la regla de «no perder funcionalidad». Siguiente paso
   recomendado: escribir pruebas del motor con un generador aleatorio
   fijo y después dividirlo (movimiento, colisiones, cartas, progresión).
2. Siguen en inglés muchos identificadores del motor y propiedades entre
   componentes (`onBuyNode`, `runOptions`, `levelState`…) y las claves del
   guardado (deben conservarse por compatibilidad). Se tradujo lo nuevo y lo
   tocado.
3. `CONFIG.debug.enabled` está en `true`: el motor imprime en consola cada
   muerte y cada choque con margen. Conviene ponerlo en `false` para
   publicar (no se cambió: es un valor de configuración).
4. Posible fallo existente (conservado a propósito): al quitar el amuleto
   principal, `amuletSelected` queda en `null`.
5. Restos del andamiaje: `components.json` (shadcn), `tailwindcss-animate` en
   `tailwind.config.cjs` y `README-MOBILE.md` duplican información.
6. Los componentes del campamento que no se tocaron (`CampShop`,
   `EquipmentPanel`, `ChestSlots`, `SkillTreePanel`, `TreeNode`, `NodeDetail`)
   conservan nombres en inglés.
7. En móvil horizontal la serpiente se ve a escala 2 (la altura útil es
   pequeña); en vertical, a escala 2 en pantallas de ~390 px de ancho.


---

# Segunda entrega — versión de teléfono y puerto de Android

## Qué cambió
**Juego sin botones en el teléfono** (pantalla táctil): deslizar en cualquier
parte gira (en cuanto el dedo avanza, sin esperar a levantarlo, y se encadenan
giros), tocar usa la habilidad 1, tocar con dos dedos la habilidad 2 y mantener
pulsado pausa. También pausan el botón Atrás de Android y salir de la app.
Guía de gestos en la primera partida y en el menú de pausa. Vibración corta.
- Antes: solo se deslizaba sobre el tablero y al levantar el dedo; Pausa,
  Abandonar y las habilidades eran botones; el tablero ocupaba ~270 px de 390.
- Ahora: HUD compacto, tablero a todo el ancho y franja informativa
  (`HudMovil`). Horizontal en tres columnas. El escritorio no cambia.

**Menús**: botones de 44 px, cofres en una fila cada uno en pantallas
estrechas, Atrás cierra hojas / vuelve al campamento, ayuda actualizada.

**Android**: `scripts/configurar-android.cjs` sustituye al script anterior:
pantalla completa inmersiva, uso de la muesca, pantalla siempre encendida,
WebView sin rebote ni menú de pulsación larga, permiso de vibración, icono
clásico/redondo/adaptable con la serpiente, arranque oscuro sin parpadeo
blanco. Flujo de CI reescrito (pruebas, SDK de Android, concurrencia,
tiempo máximo). Sin zoom, áreas seguras con respaldo para el WebView.

**Rendimiento**: menos partículas y sin filtros animados en teléfono; el
motor aplica los límites de «móvil» a cualquier pantalla táctil (antes solo
a anchos < 760 px, así que un teléfono en horizontal no los tenía).

## Archivos
**Nuevos:** `src/lib/gestos.js`, `src/lib/movil.js`, `components/game/HudMovil.jsx`,
`components/game/GuiaGestos.jsx`, `src/estilos/movil.css`,
`scripts/configurar-android.cjs`, `herramientas/generar_iconos_android.py`,
`recursos-android/` (iconos y arranque), `pruebas/gestos.prueba.mjs`.
**Modificados:** `GameScreen.jsx` (reescrito), `Hud.jsx`, `HazardBar.jsx`
(modo compacto), `Help.jsx`, `Home.jsx` y `PantallaCampamento.jsx` (Atrás),
`EscenarioCampamento.jsx`, `engine.js` (una línea: detección táctil),
`index.css` (cruceta retirada, áreas seguras), `campamento.css`, `index.html`
(sin zoom), `package.json` (scripts), `README*.md`, flujos de CI.
**Eliminados:** `MobileControls.jsx` (cruceta sin uso), `scripts/enable-android-immersive.cjs`
y **`app-debug.apk`** (era de una versión anterior; hay que compilar uno nuevo).

## Verificado (ejecutado)
- **51 pruebas automáticas** correctas (15 nuevas del reconocedor de gestos).
- **Chromium con pantalla táctil emulada (390×844)** y toques reales inyectados:
  sin ningún botón en la partida; deslizar desde el HUD (fuera del tablero) gira;
  dos giros con un solo gesto; toque → habilidad 0, dos dedos → habilidad 1;
  un deslizamiento no activa habilidades; mantener pulsado pausa; Atrás pausa
  y reanuda; segundo plano pausa; Atrás cierra hojas y vuelve de Registro y
  Resultados; 18 comprobaciones sin errores en consola. (Esta prueba encontró
  y se corrigió un fallo: el toque de dos dedos se perdía.)
- Capturas en 390×844, 360×640, 412×915 y 844×390; escritorio con ratón
  conserva paneles y botones.
- **Script de Android** ejecutado 3 veces sobre un proyecto simulado con la
  forma de la plantilla de Capacitor: resultado idéntico en cada ejecución;
  el `MainActivity.java` generado **compila** (con clases de apoyo que imitan
  la API de Android).

## NO verificado
- **No se compiló ningún APK** (sin red, sin Gradle ni SDK de Android). El
  script se probó sobre una plantilla simulada; la primera compilación real
  puede revelar diferencias con la plantilla de Capacitor 8 (el script avisa
  y no se detiene en los pasos no críticos).
- Nada se probó en un teléfono real: tacto, vibración, muesca, botón Atrás
  físico y rendimiento en gamas bajas.
- `lint` no se ejecutó (no está instalado); se revisó a mano que no sobran
  importaciones. `npm run build` real de Vite tampoco (se usó esbuild).
- La inmersión y la pantalla encendida se escribieron según la API de
  Android, pero no se vieron funcionar.

## Decisiones y cosas a vigilar
- «Sin botones» se aplicó a la **partida**. Los menús (cartas, pausa,
  resultados, campamento) siguen usando botones, grandes.
- Tocar usa una habilidad al instante: un toque accidental gasta una carga.
  Si molesta, se puede pedir doble toque en `src/lib/gestos.js`.
- Pulsación larga para pausar: 0,65 s (`PAUSA_MS`).
