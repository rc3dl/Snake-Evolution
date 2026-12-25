# Snake: Evolution en el teléfono

Guía de la versión móvil: cómo se juega, cómo está pensada la pantalla y cómo
obtener el APK de Android.

## 1. Cómo se juega (sin botones)

En una pantalla táctil la partida **no tiene ningún botón**: toda la pantalla
es la superficie de control.

| Gesto | Qué hace |
|---|---|
| Deslizar el dedo, en cualquier parte | Girar. Se gira en cuanto el dedo avanza unos píxeles; puedes encadenar varios giros sin levantarlo. |
| Tocar con un dedo | Primera habilidad |
| Tocar con dos dedos a la vez | Segunda habilidad |
| Mantener pulsado (~0,7 s) sin mover | Pausa |
| Botón Atrás de Android | Pausa; en pausa, continúa |
| Salir de la app o bloquear la pantalla | Pausa automática |

La primera partida muestra una guía de gestos sobre el tablero; la pausa la
repite. Hay una vibración corta al girar y al usar habilidades. En Ajustes se
puede apagar, y elegir cuánto hay que deslizar para girar.

Los **menús** (campamento, cartas, pausa, resultados) sí usan botones, grandes
(mínimo 44 px). En el campamento, el botón Atrás cierra la hoja abierta; desde
Registro, Ayuda o Resultados vuelve al campamento; en el campamento cierra la app.

## 2. Diseño para teléfono

- **Vertical:** HUD compacto arriba, tablero casi a todo el ancho y una franja
  informativa debajo (monedas, combo, multiplicadores, habilidades y cartas).
- **Horizontal:** datos de nivel a la izquierda, tablero en el centro y franja
  de datos a la derecha.
- La zona de la muesca y las esquinas redondeadas se respeta con
  `--sa-top/right/bottom/left` (ver `src/estilos/movil.css`).
- Sin zoom, sin selección de texto, sin menú de pulsación larga y sin rebote.
- En teléfono hay menos partículas y sin filtros animados.

El código está en `src/lib/gestos.js` (reconocedor de gestos, sin dependencias),
`src/lib/movil.js` (táctil, botón Atrás, vibración), `GameScreen.jsx`,
`HudMovil.jsx` y `src/estilos/movil.css`.

## 3. APK de Android

### Opción A: GitHub Actions (recomendada)
1. Sube el proyecto a GitHub (rama `main`).
2. Ve a **Actions → Compilar APK de Android → Run workflow** (también se ejecuta
   solo en cada push a `main`).
3. Cuando termine, descarga el artefacto **snake-evolution-debug-apk** e
   instala `app-debug.apk` en el teléfono (permite instalar apps de origen
   desconocido).

El flujo ejecuta las pruebas, compila la web, crea el proyecto Android,
aplica `scripts/configurar-android.cjs` y compila con Gradle.

### Opción B: en tu ordenador
Requisitos: Node 22, Java 21 y Android Studio (o el SDK de Android).

```bash
npm ci
npm run build
npm run android:init     # crea android/ y aplica la configuración nativa
npm run android:open     # abre Android Studio y pulsa «Run»
```

Después de cambiar la web: `npm run android:sync`.

### Qué configura `scripts/configurar-android.cjs`
- Pantalla completa inmersiva y uso de la zona de la muesca (sin franjas negras).
- Pantalla encendida solo mientras se juega (no en menús ni en pausa).
- Botón y gesto Atrás: preguntan primero al juego y solo salen desde el campamento.
- Versión tomada de `package.json` y firma de la versión release, si hay clave
  ([guía](docs/ANDROID-RELEASE.md)).
- WebView sin rebote, sin menú contextual y sin vibración del sistema.
- Permiso de vibración.
- Icono clásico, redondo y adaptable con la serpiente, y pantalla de arranque
  oscura (sin parpadeo blanco). Los PNG están en `recursos-android/` y se
  regeneran con `npm run android:iconos`.

Es idempotente: se puede ejecutar varias veces.

## 4. Problemas frecuentes
- **El APK no se instala:** activa «instalar apps de origen desconocido». Si ya
  hay una versión firmada con otra clave, desinstálala antes.
- **No aparece el APK en Actions:** abre la ejecución y revisa el paso que
  falló; el flujo deja el APK solo si Gradle termina bien.
- **Los iconos son los de Capacitor:** falta ejecutar
  `node scripts/configurar-android.cjs` después de `cap add android`.
- **Perdí el progreso al actualizar:** el progreso está en `localStorage` de la
  app. Instalar encima de la misma app lo conserva; desinstalar lo borra.
