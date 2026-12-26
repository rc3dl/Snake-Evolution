# 04 · Jefes, criaturas y progresión

Qué quedó hecho, por qué, y qué es todavía solo una idea.

## Hondón, tras el nivel 5 (hecho)

Un topo ciego de 3 × 3. Te oye, avisa, embiste en línea recta y se marea al chocar.
Entonces lo rodeas con el cuerpo. Tres veces, alrededor de un minuto.

- **El cuerpo largo, que siempre estorba, aquí es la solución.** Es la razón de este jefe.
- Cambia la regla en cada fase, no la velocidad: por encima, por debajo del suelo y con
  rebote.
- **Justicia:** no ataca si no hay salida para la serpiente entera, el aviso marca justo lo
  que hace daño y cada ocasión perdida alarga la siguiente. No hay derrumbe ni límite de tiempo.
- **Enseña a rodear.** Huecos verdes marcan dónde falta cuerpo, y con tres o menos una
  flecha dice por dónde se escaparía. La cuenta es exacta (`encuentros/cerco.js`).
- **Chocar aquí cuesta 5 segmentos,** no la partida: se pide enroscarse, y casi todas las
  derrotas eran contra el propio cuerpo. Con menos de 8 segmentos sí se pierde.
- La misma semilla da el mismo jefe. Los retos no lo tienen. No cambia ningún mapa.
- **Topillos** en los niveles 4 y 5: pequeños, inofensivos, enseñan a rodear antes.

Código: `src/game/encuentros/`. Pruebas: `jefe.prueba.mjs` y `topillo.prueba.mjs`.

## Criaturas (hecho)

Nueve, solo aspecto. Las seis de antes conservan su id y su precio. Las tres nuevas se
consiguen jugando: Enredadera al llegar al refugio, Autómata con los cuatro linajes y
la Serpiente emplumada con la primera brasa. La forma de conseguirlas se ve siempre en el Vestidor.

## Progresión (hecho)

- **Linajes.** Reunir cartas de una familia despierta un rasgo; uno por partida. La pausa
  dice qué hace y cuánto falta. Cada
  partida toma un carácter distinto.
- **Hitos** en cinco familias. Lo que aún no conoces no se anuncia.
- **Brasas.** Cinco reglas más difíciles y opcionales, tras la primera victoria.
- **Una meta a la vista**, que el jugador puede fijar.

Ninguna caduca, ninguna depende de volver mañana y todas dicen qué piden.

## Obras del campamento

Catorce mejoras que solo se ven, 52.000 monedas en total. Existen porque el árbol se
acaba y las monedas se quedaban sin uso. Se ven puestas antes de pagarlas, son para
siempre, se cambian gratis y la tienda dice que no dan ventaja. Solo se proponen como meta
con el árbol completo. Código: `obras.js`; dibujo: `EscenarioCampamento.jsx`.

## Ideas sin empezar

Se deciden **después de ver a personas jugar contra Hondón**.

- **La Antigua** (tras el 9, osario): un esqueleto que repite tu camino doce pasos después.
  Se vence haciendo que se muerda.
- **El Corazón de la Fragua** (nivel 10): se apaga tocando varios braseros a la vez con el
  cuerpo. Cambiaría la victoria, así que retos y semillas antiguas conservarían la actual.

## Descartado

Jefe que dispara, barra de vida a cabezazos, jefe cada vez más rápido, embestida que
corta el cuerpo y derrumbe durante el jefe: o no usan el cuerpo, o no se leen en un teléfono.
