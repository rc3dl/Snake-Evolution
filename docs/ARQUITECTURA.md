# Arquitectura

Una sola aplicación web (React 18 + Vite) con el tablero en Canvas 2D. En Android,
Capacitor la empaqueta dentro de un WebView; no hay código duplicado por plataforma.

```text
src/
├── pages/Home.jsx        Decide la pantalla y guarda. Único sitio que escribe el guardado.
├── game/                 Reglas. No dependen de React.
│   ├── engine.js         Partida: tiempo, movimiento, choques, cartas, derrumbe
│   ├── renderer.js       Orden del dibujo; las piezas están en dibujo/
│   ├── encuentros/       Hondón y topillos: reglas, y la guía del cerco
│   ├── generador.js      Mapas a partir de una semilla (maps.js: los diez clásicos)
│   ├── azar.js           Azar repetible y formato de las semillas
│   ├── director.js       Dificultad adaptativa
│   ├── config.js         Todos los números del balance
│   ├── biomas.js tramos.js  Aspecto y reglas de cada lugar del descenso
│   ├── linajes.js brasas.js metas.js obras.js  Progresión
│   ├── cards.js tree.js chests.js hitos.js retos.js aspectos.js rest.js
│   ├── acciones.js       Comprar, equipar, empezar y cobrar (funciones puras)
│   ├── save.js           Guardado v4: migrar, reparar, exportar, importar
│   └── ajustes.js        Preferencias del jugador
├── audio/                motorAudio.js sintetiza; partituras.js compone; sonido.js conecta
├── animacion/            Serpiente guardiana y secuencia de JUGAR
├── components/camp|game|ui   Pantallas, HUD e iconos pixel
├── lib/                  Gestos, botón Atrás, vibración, pantalla encendida y actualizaciones
├── assets/interfaz/      Marcos, texturas y fondos (los crea generar_interfaz.py)
└── estilos/, index.css   Materiales y estilos de cada pantalla
```

## Ideas que conviene conocer

**Eventos.** El motor avisa de lo que pasa con `avisar(id, datos)`. Los efectos, el sonido y
la vibración escuchan; nunca deciden. La lista está en [EVENTOS](evolucion/EVENTOS.md).

**Final de partida.** `onFinal` llega antes de la animación y es donde se guarda;
`onFinish` llega después y solo cambia de pantalla.

**Tiempo.** La serpiente avanza por *ticks*; el derrumbe tiene su propio reloj, así que
una carta que cambia la velocidad no cambia el derrumbe por accidente. En pausa no
corre nada y el tablero deja de redibujarse.

**Azar.** Mapas, cartas y manzanas usan flujos separados que salen de la misma semilla.
No uses `Math.random()` en `src/game`: rompería la repetición de partidas.

**Generador.** Cada mapa pasa unas reglas antes de usarse (casillas libres, todo
accesible, sin pasos estrechos al principio, salida lejos, sitio al empezar…). Si no
lo consigue, usa un mapa de reserva. **Si cambias el resultado de una semilla, sube
`VERSION_GENERADOR`** y las 20 huellas fijas de `pruebas/generador.prueba.mjs`.

**Guardado.** Clave `snake_evolution_save_v1` en `localStorage` (el nombre no cambia:
es la que tienen los jugadores). Al cargar se migra y se repara campo a campo; si el
texto está dañado se usa la copia `_copia`. Para añadir un campo: ponlo en
`guardadoPorDefecto` y en `sanear`. Si cambia el significado de uno existente, sube
`VERSION_GUARDADO` y escribe su migración con una prueba.

**Iconos.** Todos son pixel art en texto (`iconosJuego.js` 16×16, `iconosPixel.js`
14×14) y se dibujan con `<IconoPixel nombre="carta-escudo" />`. No se usan emojis:
cada sistema los dibuja distintos. Una prueba comprueba que no falta ni sobra ninguno.

**Aspecto.** Tres materiales con función fija y colores con dueño. Antes de añadir una
pantalla o un color, lee el [sistema visual](diseno/SISTEMA-VISUAL.md).

**Animaciones reducidas.** `html[data-movimiento="reducido"]` combina el ajuste del
juego y el del sistema. Usa ese selector, no `prefers-reduced-motion`.

**Android.** La carpeta `android/` no se versiona: `scripts/configurar-android.cjs` la
prepara tras crearla. El botón Atrás llama a `window.snakeAtras()`; si devuelve
`false`, la app sale. En el navegador se usa el historial. El actualizador nativo está en
`recursos-android/` y la interfaz solo le pide pasos: buscar, descargar, instalar.

## La serpiente guardiana

`herramientas/generar_serpiente.py` crea la hoja de 37 fotogramas de 160×160 y su
`.json`. Después de cambiarla: `python herramientas/comprobar_serpiente.py src/assets/sprites`.

Cada aspecto tiene la suya: `herramientas/generar_guardianas.py` crea `guardiana-<id>.png` con los
mismos 37 fotogramas, así que comparten `.json`, controlador y secuencia de JUGAR. Un aspecto sin
hoja propia (`esmeralda`) usa la original. Aspecto nuevo: una clase más en `GUARDIANAS`.
