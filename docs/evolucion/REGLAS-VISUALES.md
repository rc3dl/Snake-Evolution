# Reglas visuales de Snake Evolution

**Versión 1.1.** Los ids de bioma, la retícula y los colores reservados no cambiaron desde la 0.1. Los suelos son más claros y con más color que en la 0.1.

## Idea

Un descenso. La serpiente baja desde el campamento de piedra y brasa hasta el fuego que lo alimenta. Se conserva la identidad actual y cada tramo enseña un material nuevo del mismo mundo.

## Píxel y tamaño

- Casilla del tablero: **16 × 16 px de arte**, a 1 píxel real. No dibujar a 8 × 8 y duplicar: mezcla dos tamaños de píxel (hoy les pasa a la manzana, el cristal, el portal y la caja).
- En un teléfono la casilla mide unos 17 px CSS (3 mm). Un detalle de 1 px suelto no se ve: lo que deba entenderse ocupa **grupos de 2 px o más**.
- Criaturas grandes: múltiplos de 16 (32, 48, 64). Escala siempre entera. Giros solo de 90°.
- Animación por pasos: 4 a 8 fotogramas, 6 a 12 por segundo. Sin suavizado, desenfoque ni degradado continuo.

## Luz, contorno y volumen

- La luz viene de **arriba a la izquierda**. Sombra corta hacia abajo (3 px, negro al 35 %).
- Contorno oscuro del propio tono, nunca negro puro. Obligatorio en lo que se mueve o se recoge; el suelo no lleva.
- 3 o 4 tonos por material. Al oscurecer, el tono gira a frío; al aclarar, a cálido.
- Muros vistos desde arriba con cara frontal: tapa de 10 px y cara de 6 px.

## Escala de claridad (L* de 0 a 100)

| Capa | L* |
|---|---|
| Suelo, las dos losas | 13 a 21, con 4 de diferencia: se cuentan las casillas sin líneas |
| Adorno del suelo | hasta 50, pequeño y pegado a muros y bordes; centro despejado |
| Cuerpo del muro | 40 a 52; canto claro 60 a 72 |
| Serpiente, objetos, enemigos | la masa principal en 50 o más, saturada |
| Brillo puntual | 80 o más, muy pequeño |

Contraste mínimo del color principal de cualquier cosa jugable con el suelo: **3:1**, además del contorno oscuro. Una apariencia oscura necesita un borde que lo cumpla (Abismo lo logra con su contorno dorado).

## Colores con dueño (no usarlos para otra cosa en el tablero)

| Color | Significa |
|---|---|
| Rojo `#e4513a` | peligro |
| Violeta `#b48cff` | trampilla |
| Oro `#f0b541` | monedas y manzana dorada |
| Celeste `#7fc4cf` | protección |

El color nunca va solo: el peligro lleva además forma y movimiento.

## Lo que no es para recoger no debe parecerlo

Un adorno no debe parecer algo que se recoge ni un muro: sin contorno, apagado, y si brilla (faroles) solo contra la pared.

## Biomas

Son una capa visual. **No sustituyen a `zone` (`meadow`/`cave`)**, de la que dependen economía, música y derrumbe.

| Niveles | Id | Nombre | Zona actual | Formas propias |
|---|---|---|---|---|
| 1 y 2 | `pradera` | Pradera de las ruinas | meadow | sillares con musgo, matas, losas hundidas |
| 3 a 5 | `raigambre` | Raigambre | meadow | raíces y troncos redondeados, setas, hojarasca |
| Descanso | `refugio` | Refugio | — | tablones, alfombra, farol |
| 6 y 7 | `cisterna` | Cisterna hundida | cave | piedra pálida regular, mosaico, gotas |
| 8 y 9 | `osario` | Osario de los ancestros | cave | vértebras y costillas de serpientes gigantes |
| 10 | `fragua` | Corazón de la fragua | cave | basalto y hierro remachado, oro viejo |

Orden de los tonos, de oscuro a claro:

| Bioma | Suelo (junta, losa A, losa B, adorno, adorno claro) | Muro (contorno, sombra, cara, cuerpo, canto, brillo) | Acento |
|---|---|---|---|
| `pradera` | `#122118` `#1a2e22` `#1f3729` `#34603f` `#4c8052` | `#0c1312` `#26322f` `#3a4a45` `#5c6f66` `#8fa294` `#b9c6ae` | `#1f4a32` `#3a7a4d` `#79b563` |
| `raigambre` | `#1c1315` `#30231f` `#3a2a24` `#584030` `#7a5b3e` | `#140b09` `#38231a` `#543524` `#7a5236` `#a87b4f` `#cfa873` | `#3f4a22` `#6f7d35` `#b3b45a` |
| `cisterna` | `#0d1d26` `#152b3a` `#1a3445` `#2a5866` `#3e7c84` | `#0a1218` `#24384a` `#38546a` `#5b7f94` `#93b4bd` `#c9dbd3` | `#1d5560` `#2f8286` `#6bb8ae` |
| `osario` | `#17161c` `#292830` `#32313a` `#4c4954` `#6a6670` | `#14110f` `#3a3430` `#5a5147` `#857a67` `#b5a88b` `#dccfad` | `#4a3a4e` `#75607a` `#a893a6` |
| `fragua` | `#0d0f12` `#1e2227` `#262b31` `#3c434b` `#566069` | `#08090b` `#22272e` `#363e48` `#566270` `#8795a1` `#bcc7cb` | `#5a4420` `#8f6d2f` `#c9a14c` |
| `refugio` | `#22130c` `#3a2417` `#442b1b` `#5f3f28` `#825a37` | `#0c1113` `#2a3538` `#3d4a4d` `#5b6b6c` `#8a9a95` `#b3bdb2` | `#7a2f22` `#a8482f` `#d08a4c` |

Materiales comunes de interfaz y campamento:

- piedra: `#0c1113` `#1c2427` `#2a3538` `#3d4a4d` `#5b6b6c` `#8a9a95`
- madera: `#1a0e08` `#3b2114` `#5b3520` `#7f4d2b` `#ab763f` `#d6a262`
- brasa: `#3a1208` `#8a3512` `#cf6a1c` `#f09a34` `#ffcb62` `#ffedb0`
- pergamino: `#3a281a` `#8d6f45` `#c2a36d` `#dfc793` `#eedcb0` `#faf0d2`

## Quién dibuja qué

- **Este hilo:** suelos, muros, marcos, fondos, derrumbe y lava, campamento, manzanas, cristal, trampilla, caja y muro barredor.
- **Serpiente y criaturas:** la serpiente y el enemigo móvil (`mover`). **Jefes:** sus sprites. **Game feel:** partículas y efectos. **Interfaz:** iconos, cartas y HUD.
