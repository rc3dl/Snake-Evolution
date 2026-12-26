# Sistema visual: «Campamento de piedra y brasa»

Cada menú es un objeto del campamento, iluminado por el fuego. Es la dirección A de
[REFERENCIAS.md](REFERENCIAS.md), con dos ideas de las otras: un color solo para el
peligro (B) y una silueta propia por familia de carta (C).

## Qué fallaba

Diagnóstico sobre capturas reales de todas las pantallas, en PC y teléfono:

- Paneles, botones, cartas y pestañas eran la misma caja violeta.
- En PC, los datos ocupaban todo el ancho por arriba y el tablero se quedaba en 475 de 720 píxeles.
- Los resultados no enseñaban ningún botón sin desplazarse.
- La letra confundía C con O y B con 6 y 8.
- La serpiente del tablero no se parecía a la del campamento.

![Antes y después en PC](capturas/antes-despues-pc.jpg)
![Antes y después en teléfono](capturas/antes-despues-movil.jpg)

## Reglas

**Tres materiales, cada uno con un trabajo.** No se mezclan.

| Material | Para qué | Clase |
|---|---|---|
| Piedra | Dónde estás: hojas, pausa, marco del tablero | `.losa`, `.hueco` |
| Madera | Qué puedes hacer; en **brasa**, la acción principal | `.btn-ghost`, `.opcion`, `.btn-primary`, `.btn-buy` |
| Pergamino | Qué lees y eliges: cartas, informe, notas | `.pergamino`, `.carta` |

**Lo que solo informa no lleva caja.** Los datos de la partida van escritos en el muro y
las listas se separan con una ranura.

**Colores con dueño.** Rojo `#e4513a` = peligro. Violeta `#b48cff` = trampilla. Oro
`#f0b541` = monedas. Celeste `#7fc4cf` = protección. No los uses para otra cosa; los
iconos conservan su paleta.

**Una sola idea protagonista por pantalla.** En el campamento, la guardiana. En la
partida, el tablero. En la elección, las cartas.

**Letra.** Jersey 10 para títulos y cifras grandes, Jersey 25 para el texto (licencia
OFL). Se eligió Jersey 25 porque distingue 6, 8 y 0 también a 17 píxeles. Mínimo 16
píxeles, sin mayúsculas sostenidas y sin negrita simulada.

**Píxeles.** `--p` es lo que mide en pantalla un píxel del dibujo; siempre entero.
Movimiento con `steps()`, nunca suave. Sin desenfoques ni sombras difusas.

## Partida

- El tamaño que falta es la propia serpiente, casilla a casilla, hasta la trampilla.
- La próxima fila en caer está siempre agrietada. Cuando se acerca la hora se agrieta
  más, se enrojece y late: se entiende también sin distinguir el rojo.
- La serpiente es un cuerpo continuo con rombos, como la guardiana, y la cola se afina.
- En PC los datos van a los lados. Con menos de 760 píxeles de ancho, en vertical o en
  pantalla táctil pasan encima y debajo.

## Dónde tocar

| Qué | Archivo |
|---|---|
| Colores, letra, escala | `src/index.css`, y los mismos colores en `tailwind.config.cjs` |
| Botones, losas, pergamino | `src/estilos/materiales.css` |
| Partida, cartas, informe | `src/estilos/partida.css` |
| Campamento y hojas | `src/estilos/campamento.css` |
| Contenido de las hojas | `src/estilos/paneles.css` |
| Tablero | `src/game/renderer.js` |
| Marcos, texturas, rótulo, fondos | `herramientas/generar_interfaz.py` → `npm run interfaz` |

Todo el dibujo es propio y sale de ese generador: no edites los PNG a mano.
