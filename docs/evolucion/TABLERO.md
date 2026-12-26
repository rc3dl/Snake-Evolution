# Láminas del tablero

Arte original de este proyecto, hecho por el especialista de arte y biomas. Vive en `src/assets/tablero` a 1x; lo usa `src/game/dibujo/escenario.js`.

## `bioma-<id>.png`, 256 × 96, casillas de 16 px (columna, fila)

| Zona | Contenido |
|---|---|
| fila 0, col 0-3 y 4-7 | suelo A y suelo B, 4 variantes. Variante 0 la más lisa: 55 % / 25 % / 10 % / 10 % |
| fila 0, col 8-11 | esquinas interiores de muro: NO, NE, SE, SO (se pintan encima) |
| fila 0, col 12-15 | labio del derrumbe, 16 × 6, 4 variantes, avanza hacia arriba; girar 90° |
| filas 1 y 2 | muro, 2 variantes. Columna = arriba·1 + derecha·2 + abajo·4 + izquierda·8 (vecino que también es muro) |
| filas 3-5, col 0-3 | 3 adornos de suelo, 4 fotogramas, 220 ms |
| filas 3-5, col 4-6 | emblema de suelo de 48 × 48, uno por nivel |
| filas 3-4, col 8-11 | segundo suelo (losas, musgo, mosaico, rejilla): fila 3 tono A, fila 4 tono B. En manchas. El refugio no tiene |
| filas 3-5, col 12-15 | grietas de aviso, un nivel por fila, 4 variantes |

- `manto-<id>.png`: derrumbe continuo de 64 × 64. Lava (`cisterna`, `osario`, `fragua`): 4 fotogramas en horizontal, 260 ms. Escombro (`pradera`, `raigambre`): 1 fotograma. El refugio no tiene.
- `luz-<id>.png`: 320 × 320, luz del lugar y sombra de esquinas, con su transparencia. Va sobre suelo y muros y debajo de todo lo jugable. En la arena de 16 × 16 se recorta el centro. Sustituye a la viñeta degradada.
- `objetos.png` y `objetos.json`: manzanas, cristal, trampilla (cerrada, abriéndose, abierta), caja, aviso de caja y rodillo del muro barredor.

## Tono cálido del suelo (sustituye a WARM)

Capa plana sobre suelo y adornos, antes de los muros, con opacidad de 0 a 0,5 en 6 pasos.

| pradera | raigambre | cisterna | osario | fragua |
|---|---|---|---|---|
| `#54361a` | `#5e2c14` | `#4a2320` | `#4e2218` | `#561c0a` |

## Coste

Mediana por fotograma con la CPU frenada 6 veces, escritorio sin GPU, mismas escenas: nivel 2 pasa de 6,5 a 4,5 ms; nivel 7 de 7,5 a 4,5; nivel 10 de 7,9 a 5,0. Suelo y muros se pintan una vez por nivel y otra si se rompe un muro.
