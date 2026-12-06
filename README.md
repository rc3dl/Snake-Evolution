# Snake Evolution — Pixel Mobile / Android

Proyecto independiente de **Snake Evolution**, con estética pixel art y adaptación de interfaz y controles para teléfonos. Esta documentación describe la estructura que contiene esta edición y cómo ejecutarla; no implica que se haya certificado su funcionamiento en todos los dispositivos.

## 1. Objetivo de esta edición

Esta versión combina:

- La presentación pixel art: fuentes pixeladas, paneles, botones y estilos visuales propios.
- La adaptación responsive para pantallas estrechas y orientación horizontal.
- Controles táctiles mediante cruceta y gestos de deslizamiento sobre el tablero.
- La base de juego existente: motor, mapas, cartas, mejoras, peligros, habilidades y guardado local.
- Configuración de Capacitor para preparar un proyecto Android a partir de la aplicación web.

La adaptación móvil se concentra principalmente en la interfaz y en la entrada táctil. No se ha planteado como una reescritura de las reglas del juego.

## 2. Requisitos

- Node.js compatible con Vite 8 (se recomienda Node.js 22.12 o posterior).
- npm.
- Para Android: Android Studio, Android SDK y un JDK compatible con la versión de Gradle/Android que genere Capacitor.

En Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, utiliza `npm.cmd` en los comandos.

## 3. Instalar y ejecutar en ordenador

Abre la terminal dentro de la carpeta que contiene `package.json` (en el ZIP, `I.P.T.CH-main`).

```powershell
npm.cmd install
npm.cmd run dev
```

Vite mostrará una dirección local. Para generar la versión de producción:

```powershell
npm.cmd run build
```

Para revisar la compilación local:

```powershell
npm.cmd run preview
```

Para ejecutar el análisis ESLint:

```powershell
npm.cmd run lint
```

> Este ZIP no incluye `package-lock.json`. Por eso se debe utilizar `npm install` para crear el archivo de bloqueo localmente. No uses `npm ci` hasta que exista un `package-lock.json` generado y guardado junto al `package.json`.

## 4. Probar desde un teléfono en la misma red

1. Conecta el ordenador y el teléfono a la misma red Wi-Fi.
2. Ejecuta `npm.cmd run dev` en el ordenador.
3. Busca en la salida de Vite la dirección de red (Network), no solamente `localhost`.
4. Abre esa dirección desde el navegador del teléfono.

Si Windows Firewall pregunta, permite el acceso de Node/Vite en la red privada. La conexión por LAN sirve para probar la interfaz web y los controles táctiles; no equivale a instalar la APK.

## 5. Controles táctiles

Durante una partida:

- **Cruceta:** pulsa arriba, abajo, izquierda o derecha para cambiar la dirección.
- **Deslizamiento:** desliza el dedo sobre el área del tablero; el gesto debe superar un desplazamiento mínimo para registrarse.
- **Habilidades:** toca los botones de habilidad disponibles en el HUD.
- **Cartas:** toca la carta que quieras elegir cuando aparezca la selección.
- **Pausa:** utiliza el botón Pausa; el panel permite continuar o abandonar.
- **Abandonar:** termina la partida desde el botón correspondiente.

La cruceta se desactiva mientras la partida está pausada, cuando hay una selección de cartas abierta o cuando la partida ha terminado. El motor también recibe las direcciones durante el estado de descanso mediante su método específico.

En ordenador se mantienen las indicaciones de teclado que muestra la interfaz.

## 6. Diseño para pantallas móviles

La adaptación busca que el juego sea cómodo de usar, no solamente que quepa en una pantalla pequeña:

- El campamento se reorganiza para desplazamiento vertical.
- La pantalla de partida evita el desplazamiento de la página mientras se juega.
- El tablero intenta ocupar el mayor cuadrado posible dentro del espacio central disponible.
- Los laterales del HUD pueden redistribuirse en franjas en pantallas estrechas.
- Los controles táctiles quedan debajo del área de juego y las acciones de pausa/abandono se mantienen accesibles.
- Se contemplan cambios de tamaño y orientación mediante observadores de redimensionamiento.

La comodidad final depende de la resolución, relación de aspecto, barras del sistema y navegador del dispositivo. Debe verificarse en teléfonos reales, tanto en vertical como en horizontal.

## 7. Preparar Android con Capacitor

Primero instala dependencias:

```powershell
npm.cmd install
```

Añade la plataforma Android una sola vez:

```powershell
npx.cmd cap add android
```

Construye la web y sincroniza los archivos con Android:

```powershell
npm.cmd run android:sync
```

Abre el proyecto nativo en Android Studio:

```powershell
npm.cmd run android:open
```

Después, desde Android Studio, selecciona un dispositivo o emulador y ejecuta la aplicación. Para generar un APK de depuración, utiliza la opción de compilación de APK de Android Studio (Build > Build Bundle(s) / APK(s) > Build APK(s)).

Cuando cambies código web, vuelve a ejecutar `npm.cmd run android:sync` antes de compilar la aplicación Android.

### Scripts disponibles

| Comando | Función |
|---|---|
| `npm run dev` | Inicia Vite en modo desarrollo y escucha en la red local. |
| `npm run build` | Genera la aplicación web en `dist`. |
| `npm run preview` | Sirve la compilación para revisión local. |
| `npm run lint` | Ejecuta ESLint. |
| `npm run probar` | Ejecuta las pruebas automáticas de `pruebas/` (animación, secuencia de JUGAR y reglas del campamento). |
| `npm run sprites` | Regenera la serpiente guardián en pixel art (necesita Python 3 con Pillow y NumPy). |
| `npm run android:init` | Añade la plataforma Android; solo una vez. |
| `npm run android:sync` | Compila la web y sincroniza Capacitor con Android. |
| `npm run android:open` | Abre el proyecto Android en Android Studio. |

## 8. Compilación mediante GitHub Actions

El archivo `.github/workflows/android-apk.yml` define un flujo para iniciar una compilación desde GitHub Actions. Está configurado para ejecución manual (`workflow_dispatch`) y también ante push a `main`.

El flujo instala dependencias, compila la web, añade/sincroniza Android, compila un APK de depuración y publica el APK como artefacto de la ejecución. La compilación remota debe verificarse en el repositorio después de subir esta versión; la presencia del workflow no significa que ya exista un APK generado.

## 9. Estructura del código

```text
I.P.T.CH-main/
├── .github/workflows/        # Automatización de compilación Android
├── herramientas/             # Generadores de la serpiente y de los iconos de Android
├── recursos-android/         # Iconos y arranque de Android (se copian al compilar)
├── scripts/                  # Configuración nativa de Android
├── pruebas/                  # Pruebas automáticas (node --test)
├── public/                   # Recursos públicos
├── src/
│   ├── animacion/            # Controlador de animaciones y guion de JUGAR
│   ├── assets/sprites/       # Spritesheet pixel art y su descripción (.json)
│   ├── components/
│   │   ├── camp/             # Campamento: escena, serpiente, navegación, hojas
│   │   ├── game/             # Pantalla de partida, HUD, cartas y controles
│   │   └── ui/               # Iconos pixel art
│   ├── estilos/              # CSS del campamento y del teléfono
│   ├── lib/                  # Gestos táctiles, botón Atrás y vibración
│   ├── game/                 # Motor, reglas, progresión y guardado
│   ├── pages/                # Pantalla principal (Home)
│   ├── App.jsx               # Punto de entrada de la interfaz
│   ├── main.jsx              # Monta React y carga los estilos
│   └── index.css             # Estilos globales, partida y paneles
├── capacitor.config.json     # Configuración Capacitor
├── index.html                # Documento HTML inicial
├── package.json              # Dependencias y scripts
└── vite.config.js            # Configuración de Vite
```

### Archivos clave

| Archivo | Responsabilidad |
|---|---|
| `src/main.jsx` | Monta React en el elemento raíz del HTML y carga los estilos. |
| `src/App.jsx` | Muestra la pantalla principal (no hay rutas: el juego es una sola pantalla). |
| `src/pages/Home.jsx` | Decide qué pantalla se ve (campamento, partida, resultados, registro, ayuda) y guarda el progreso. |
| `src/game/acciones.js` | Reglas de progresión del campamento como funciones puras: comprar, equipar, abrir cofres, preparar partida y registrar resultado. |
| `src/game/engine.js` | Motor de la partida: estado, movimiento y reglas. |
| `src/game/renderer.js` | Dibuja el tablero y sus elementos en Canvas con la estética pixel art. |
| `src/game/maps.js` | Datos y generación/estructura de mapas. |
| `src/game/cards.js` | Datos y lógica de cartas. |
| `src/game/tree.js` | Árbol de habilidades: nodos, costes, efectos y poder total. |
| `src/game/chests.js` | Ranuras de cofres y reparto de reliquias. |
| `src/game/save.js` | Guardado y carga del progreso (con recuperación si el guardado está dañado). |
| `src/animacion/controladorAnimacion.js` | Decide qué fotograma se muestra: clips, estados, transiciones y eventos. No depende de React. |
| `src/animacion/secuenciaJugar.js` | Guion del botón JUGAR (amenaza → siseo → embestida → impacto → fundido). |
| `src/components/camp/PantallaCampamento.jsx` | Pantalla del campamento: une escena, cabecera, navegación y secuencia. |
| `src/components/camp/SerpienteGuardian.jsx` | Dibuja la serpiente en un canvas a partir del spritesheet. |
| `src/components/camp/EscenarioCampamento.jsx` | Fondo, plataforma de piedra, braseros y partículas. |
| `src/components/camp/HojaSeccion.jsx` | Hoja modal donde se abren árbol, tienda, equipo y cofres. |
| `src/components/game/GameScreen.jsx` | Conecta el motor con Canvas, HUD, eventos táctiles y controles de partida. |
| `src/lib/gestos.js` | Reconocedor de gestos (deslizar, tocar, dos dedos, mantener). Sin dependencias. |
| `src/lib/movil.js` | Detección táctil, botón Atrás de Android y vibración. |
| `src/components/game/HudMovil.jsx` | Franja informativa de la partida en teléfono. |
| `scripts/configurar-android.cjs` | Configuración nativa de Android (pantalla completa, muesca, iconos). |
| `src/estilos/campamento.css` | Estilos del campamento (cabecera `.pc-*`, fases, móvil vertical y horizontal). |
| `src/estilos/movil.css` | Estilos del teléfono: partida sin botones, HUD compacto, áreas seguras. |
| `src/index.css` | Estilos pixel art de la partida y de los paneles reutilizados. |
| `herramientas/generar_serpiente.py` | Genera el spritesheet y su `.json`. |
| `capacitor.config.json` | Identificador, nombre y carpeta web usada por Capacitor. |

### Campamento y animación de la serpiente

La serpiente guardián es un **spritesheet pixel art** (`src/assets/sprites/serpiente-guardian.png`, 37 fotogramas de 160 × 160 px, 24 colores, sin suavizado). Su descripción está en `serpiente-guardian.json`: tamaño de fotograma, columnas y los clips.

| Clip | Fotogramas | Uso |
|---|---|---|
| `idle` | 6 | Respiración en reposo (bucle). |
| `parpadeo` | 3 | Parpadeo ocasional. |
| `cola` | 6 | Movimiento de cola ocasional. |
| `amenaza` | 5 | Levanta la cabeza y los ojos brillan más. |
| `siseo` | 6 | Abre la mandíbula y saca la lengua. |
| `ataque` | 6 | Embestida hacia el espectador (el fotograma 3 es el impacto). |
| `regreso` | 5 | Vuelve a la posición de reposo. |

**Cómo se reproduce.** `ControladorAnimacion` mantiene un *estado* (por ejemplo `reposo`, `amenaza`, `embestida`) y avanza los fotogramas con el tiempo que recibe en `actualizar(dtMs)`. La tabla `ESTADOS` indica qué clip suena y qué ocurre al terminar (repetir, pasar a otro estado o quedarse en el último fotograma). `SerpienteGuardian.jsx` solo dibuja el fotograma actual con escala entera.

**Qué pasa al pulsar JUGAR.** `SecuenciaJugar` encadena las fases con los eventos del controlador: la interfaz se aparta, la serpiente amenaza, sisea y embiste; en el impacto hay fogonazo, sacudida y partículas; después un fundido da paso a la partida. Dura unos 1,8 s. Solo se ejecuta una vez (una segunda pulsación no la reinicia) y cualquier tecla o clic durante la secuencia la acelera. Con «reducir movimiento» activado en el sistema, solo hay un fundido breve.

**Cómo cambiar el dibujo.** Edita `herramientas/generar_serpiente.py` (poses, colores, tamaños) y ejecuta `npm run sprites`. Si cambias el número de fotogramas de un clip, el `.json` se actualiza solo.

**Cómo añadir una sección al campamento.** Añade su entrada en `SECCIONES` (`PantallaCampamento.jsx`), un icono 14 × 14 en `src/components/ui/iconosPixel.js` y su contenido dentro de `HojaSeccion`.

## 10. Guardado y datos

El proyecto independiente documenta el guardado del progreso en el almacenamiento local del navegador. Esto significa que el progreso pertenece al almacenamiento local de esa instalación/navegador; no se debe asumir sincronización en la nube ni transferencia automática entre dispositivos.

Antes de borrar datos de la aplicación, limpiar el almacenamiento del navegador o desinstalar una APK, realiza una copia de seguridad si el progreso es importante.

## 11. Lista de pruebas recomendada

Antes de considerar estable una compilación, comprueba:

- [ ] `npm install` termina sin errores.
- [ ] `npm run build` termina correctamente.
- [ ] `npm run probar` termina sin fallos.
- [ ] El campamento carga, la serpiente anima y las secciones (árbol, tienda, equipo, cofres, registro, ayuda) se abren y se cierran.
- [ ] JUGAR ejecuta la secuencia completa y entra en la partida una sola vez.
- [ ] Se puede iniciar una partida y el tablero se ve completo.
- [ ] La cruceta cambia correctamente la dirección.
- [ ] Los gestos de deslizamiento cambian correctamente la dirección.
- [ ] Las habilidades se pueden activar desde el HUD.
- [ ] La selección de cartas se puede completar.
- [ ] Pausa, reanudación y abandono funcionan.
- [ ] Los resultados y las recompensas se muestran correctamente.
- [ ] El progreso permanece después de cerrar y volver a abrir.
- [ ] La interfaz se comprueba en vertical y horizontal.
- [ ] Se prueba en un teléfono real y en el APK Android.

## 12. Alcance y limitaciones conocidas

- Esta documentación no certifica una prueba completa de juego ni una compilación APK exitosa.
- El ZIP no contiene la carpeta nativa `android`; se crea con `npx cap add android`.
- El ZIP no incluye `package-lock.json`; `npm install` debe generarlo.
- La compatibilidad y el rendimiento deben comprobarse en los dispositivos objetivo.
- No se incluye un servicio de cuentas ni sincronización online en la configuración descrita aquí.

## 13. Tecnologías principales

- React y React DOM.
- Vite.
- Canvas 2D para el tablero.
- CSS y Tailwind CSS.
- Lucide React para iconos de interfaz (los iconos del campamento son pixel art propios).
- Fontsource: Press Start 2P y Pixelify Sans.
- Capacitor para empaquetado Android.

---

**Edición:** Pixel Mobile / Android  
**Nombre del paquete:** `snake-evolution-standalone`  
**Versión declarada en `package.json`:** `1.0.0`  
**Identificador Android:** `com.snakeevolution.game`
