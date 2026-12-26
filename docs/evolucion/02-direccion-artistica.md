# 02 · Dirección artística

**Un descenso.** La serpiente baja desde el campamento de piedra y brasa hasta el fuego
que lo alimenta. Cada tramo enseña otro material del mismo mundo. La identidad de la 1.1.0
se conserva; lo que cambia es que ahora también está en el tablero.

Las medidas, paletas y colores con dueño están en [REGLAS-VISUALES.md](REGLAS-VISUALES.md);
las láminas, en [TABLERO.md](TABLERO.md); los menús, en
[SISTEMA-VISUAL.md](../diseno/SISTEMA-VISUAL.md).

## Lugares

| Niveles | Lugar | Se reconoce por | Enemigo móvil |
|---|---|---|---|
| 1 y 2 | Pradera de las ruinas | sillares con musgo, matas | erizo |
| 3 a 5 | Raigambre | raíces, setas, hojarasca | escarabajo |
| tras el 5 | Hondón y el Refugio | tierra revuelta; luego madera y farol | el topo; topillos en 4 y 5 |
| 6 y 7 | Cisterna hundida | piedra pálida, mosaico, gotas | cangrejo |
| 8 y 9 | Osario de los ancestros | costillas de serpientes gigantes | araña |
| 10 | Corazón de la fragua | basalto, hierro remachado | ascua |

El lugar es solo imagen y música: no toca `zone`, de la que dependen economía y derrumbe.

## Decisiones

- **Escala entera.** El tablero se amplía ×1, ×2, ×3… Antes, a ×1,64 o ×1,75, unos píxeles
  salían más anchos que otros. A cambio puede quedar algo de sitio libre alrededor.
- **La serpiente es una tira que avanza por su camino.** Cada casilla enseña el trozo que
  le toca según su distancia a la cabeza, también en las curvas.
- **Nueve criaturas, no nueve colores.** Cambia la silueta (patas, placas, costillas,
  hojas) y no la lectura: mismo tamaño de cabeza, posición y ritmo. Son solo aspecto.
- **El campamento cuenta tu historia.** Setas, fuente, cráneo y enredadera aparecen al
  llegar a su nivel; los ojos y estandartes, al ganar. Las
  [obras](04-propuesta-bosses-skins-biomas.md#obras-del-campamento) las elige el jugador.
- **Rojo, violeta, oro y celeste tienen dueño** en el tablero, y nunca informan solos:
  siempre hay forma o movimiento.
- **El viento usa celeste en el tablero** igual que en su emblema, aunque se pensó en verde:
  con dos colores parecía otra cosa.
- **Con movimiento reducido** no hay temblor ni ambiente, y lo que informa se queda quieto
  en su sitio. No se pierde ningún aviso.

## Cómo se hace el arte

Todo es propio y sale de código o de láminas dibujadas píxel a píxel; no hay material de
terceros ni imágenes generadas. Los generadores están en `herramientas/`
(`generar_*.py`, `tablero/`). Los de campamento, obras, marcos y criaturas grandes se
quedaron con los entregables del proyecto y no están en el repositorio.

## Antes y después

Misma semilla y mismo momento en las dos versiones.

![Antes, 1.1.0](capturas/antes-movil.jpg)
![Después](capturas/despues-movil.jpg)
![Pantallas nuevas](capturas/nuevo-movil.jpg)
![En PC](capturas/despues-pc.jpg)
