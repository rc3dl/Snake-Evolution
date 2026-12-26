# Eventos y tiempos

**Versión 1.1, 2026-12-25 (hora de Panamá).** Añade `distancia`, `tarda`, `precio` y `piel`. Los nombres y los momentos son estables; las duraciones pueden afinarse unos milisegundos al probar. Contrastado con `rc3dl/Snake-Evolution` en `f502e55`.

Es la lista única que comparten imagen, sonido y vibración. El motor avisa, y cada sistema presenta. Nada de lo que hay aquí cambia posiciones, choques ni azar.

## Cómo se avisa

```js
// Nuevo canal, junto al onSonido actual (que se conserva tal cual).
motor.onEvento(id, datos)
```

- **T** = duración de un paso = `1000 / tps`. A 6, 7 y 8 pasos por segundo son 167, 143 y 125 ms.
- **0 ms** = el instante en que el motor decide el hecho.
- **contacto** = cuando se *ve* ocurrir. El motor decide que se come la manzana al empezar el paso y la cabeza tarda en llegar: el mordisco se ve en `0,3 T` (38 a 50 ms). Llega en `datos.contactoMs`.
- El sonido del mordisco debe ir en `contexto.currentTime + contactoMs / 1000`, no con `setTimeout`.
- `sonar()` ignora los nombres que no conoce, así que se pueden emitir eventos antes de que exista su sonido.
- En pausa no se emite nada y los efectos se congelan. Al volver de segundo plano no se recuperan efectos atrasados.

## Lista

Prioridad: **4** momento único, **3** cambia lo que debes hacer, **2** recompensa o herramienta, **1** cotidiano, **0** ambiente. «Sonido hoy» es el nombre actual en `motorAudio.js`.

| Id | Cuándo | Datos | Línea de tiempo visual (ms) | Vibración | Sonido hoy | P |
|---|---|---|---|---|---|---|
| `giro` | Se acepta un giro en la cola | `dir` | 0 los ojos miran al giro; duran hasta girar | 10 (hoy 6) | no; mejor callado | 1 |
| `manzana` | Se come una | `x y tipo combo mult distMult monedas contactoMs largo` | 0 boca abierta · contacto: mordisco y partículas 260 · bulto que baja por el cuerpo, 35 por segmento, máximo 600 · número 700 | ninguna; oro 14; cristal 10-30-10 | `manzana` `oro` `cristal` | 1; especiales 2 |
| `combo-tramo` | El combo pasa a ×2, ×3, ×5 o ×10 | `mult x y contactoMs` | contacto + 60: anillo 360 y rótulo 900; los rombos quedan encendidos | 14 | **falta** | 2 |
| `combo-fin` | Se apaga un combo de ×2 o más | `mult` | 0 a 300 los rombos se apagan de cola a cabeza | no | **falta**, muy suave | 1 |
| `oferta` | Se abre la elección de carta | `cartas` | 0 a 140 se ve el mordisco · 140 cartas, escalón de 50 entre ellas, 180 cada una · se admite toque desde 260 | no | `carta` (a 140) | 2 |
| `carta-elegida` | Se elige | `id familia rareza nivel` | la elección se cierra al instante · 0 a 300 destello del color de la familia en la serpiente | 16 | **falta** | 2 |
| `especial-aparece` | Sale oro o cristal | `x y tipo` | 0 a 220 brote y dos destellos | no | **falta**, corto | 1 |
| `especial-perdida` | Se agota su tiempo | `x y tipo` | parpadea en sus 12 últimos pasos · 0 a 200 se deshace | no | no | 1 |
| `salida-abierta` | Se abre la trampilla | `x y desde` | 0 a 450 una estela va de la cabeza a la trampilla · 300 a 700 hojas que se abren · 700 anillo 420; luego latido suave | 12-60-18 | `salida` | 3 |
| `nivel-superado` | Se cruza la trampilla | `nivel x y tarda` | 0 a 550 el cuerpo entra por el agujero · 450 a 700 las losas cierran hacia ella | 18-40-18 | `nivel` | 4 |
| `nivel-inicio` | Aparece el tablero nuevo | `nivel zona x y` | 0 a 320 las losas se abren desde la serpiente | no | no | 2 |
| `cuenta` | Cada segundo de la cuenta atrás | `n` (2, 1, 0) | 0 golpe del número 160; con 0, `¡YA!` 300 | no; con 0, 12 | **falta** | 2 |
| `derrumbe-aviso` | Faltan 12 unidades (1,7 s) | `fila dir zona ms distancia` | 0 grietas y rojo; tiemblan piedrecillas hasta que cae | no | **falta**, se une al retumbar | 3 |
| `derrumbe-avance` | Cae una fila | `fila dir zona distancia` | **0 la fila ya se ve mortal** · 0 a 260 caen piedras o sube la lava, en oleada desde el centro · sacudida 1 a 2 px, 160 | solo si `distancia` ≤ 3: 18 | **falta** | 3 |
| `roce` | La fila cae pegada al cuerpo (`distancia` 0) | `x y` | 60 a 360 chispas en el segmento más expuesto | 24 | **falta** | 2 |
| `choque-gracia` | Choca y empieza el margen | `x y tipo ms` | 0 cabeza aplastada 2 px y ojos abiertos hasta que se resuelve | no | **falta**, golpe seco breve | 3 |
| `rescate` | Giro a tiempo | `x y dir` | 0 a 220 estela y polvo hacia atrás · rótulo 700 | 20 | `rescate` | 3 |
| `escudo` | El escudo absorbe | `x y roto` | 0 a 90 silueta clara · 0 a 420 esquirlas celestes · sacudida 3 px, 200 · después, anillo mientras sea intocable | 30-40-20 | `escudo` | 4 |
| `armadura` | La armadura absorbe | `x y` | igual, con esquirlas de piedra y sacudida 2 px | 26 | `escudo` | 3 |
| `intocable-fin` | Le quedan 3 pasos | — | el anillo parpadea a pasos hasta acabar | no | **falta**, aviso suave | 2 |
| `muro-roto` | Perforar o escudo rompen piedra | `x y` | 0 a 380 cascotes · polvo 300 · sacudida 2 px, 140 | 22 | **falta** | 2 |
| `habilidad` | Se usa una | `id nivel x y`; en `muda`, `piel` | ver la tabla siguiente | 16 | `habilidad` | 2 |
| `habilidad-lista` | Acaba su recarga | `id` | 0 a 240 destello en su hueco del HUD | no | **falta**, muy suave | 1 |
| `tunel` | Cruza un borde | `de a` | 0 a 260 anillo en la salida y otro en la entrada | 14 | **falta** | 2 |
| `bloque-aviso` | Un bloque temporal va a salir | `casillas ms` | late cada vez más deprisa | no | no | 2 |
| `bloque-solido` | Ya es sólido | `casillas` | **0 ya se ve sólido** · 0 a 140 golpe y polvo | no | **falta**, a volumen según cercanía | 2 |
| `compra` | Compra en el descanso | `x y id precio` | 0 a 300 el objeto salta a la serpiente · chispas 260 | 16 | `compra` | 2 |
| `compra-negada` | No alcanza | `x y id` | 0 a 180 el precio niega de lado a lado | 10-40-10 | **falta** | 1 |
| `muerte` | Fin por choque o derrumbe | `x y causa` | 0 a 80 quieto con el choque a la vista · 80 sacudida 3 px, 220 · 80 a 480 el cuerpo se apaga de cabeza a cola · 620 resultados | 40-50-90 **en 0** | `muerte` | 4 |
| `victoria` | Se completa la partida | `x y nivel` | 0 a 550 entra por la trampilla · 550 ola dorada y tres anillos (550, 750, 950) · 1700 resultados | 20-60-20-60-60 en 550 | `victoria` (a 550) | 4 |
| `pausa` / `reanudar` | — | — | 0 todo se congela | 28 | `pausa` | 2 |

### Habilidades

| `id` | Visual (ms) | Carácter sonoro sugerido |
|---|---|---|
| `freno` | 0 a 300 onda hacia dentro; mientras dura, eco del cuerpo | baja, se espesa |
| `impulso` | 0 a 200 polvo atrás; mientras dura, líneas de velocidad | sube, aire |
| `puntal` | 0 a 280 vigas que se clavan en el frente; quedan mientras está detenido | madera, tres golpes a 0, 70 y 140 |
| `perforar` | 0 brillo en el morro hasta gastarlo | carga metálica |
| `salto` | 0 a 180 sombra que se separa · 180 polvo al caer | salto y golpe a 180 |
| `muda` | 0 a 450 la piel vieja queda clara y se deshace de cola a cabeza | seda, papel |

## Reglas cuando coinciden

1. **Un solo temblor a la vez**: gana el más fuerte y no se suman.
2. Un evento de prioridad 3 o 4 acorta a la mitad los adornos de prioridad 0 y 1 que estén en marcha.
3. Mordisco y tramo de combo en el mismo paso: suenan los dos, el tramo 60 ms después.
4. Si la manzana abre cartas, el mordisco se ve y se oye completo antes de que aparezcan.
5. `muerte` y `victoria` cancelan todo lo demás, también los sonidos cotidianos.
6. Muerte y victoria se saltan con un toque o una tecla. El control nunca espera a una animación.

## Movimiento reducido

Se conserva **qué** ha pasado y se quita el recorrido: sin temblor, sin partículas que viajan, sin estelas ni oleadas. En su lugar, un marco fijo de 200 a 400 ms o un cambio de color. Muerte 250 ms, victoria 600 ms, cruce de trampilla 350 ms. El sonido y la vibración no cambian; la vibración tiene su propio ajuste.

## Jefes

Los produce `src/game/encuentros/hondon.js` (`presentar`). Todos llevan `x y` (el centro del jefe). `jefe-aviso` siempre lleva `ms`, y en `jefe-ataque` la zona mortal se ve completa en 0 ms.

| `id` | Cuándo | Datos |
|---|---|---|
| `jefe-suelo` | El suelo se abomba antes de asomar | `casillas ms` |
| `jefe-entra` | Asoma por primera vez | `id` |
| `jefe-escucha` | Cada vez que asoma | `fase` |
| `jefe-aviso` | Se fija la franja | `patron rebote hondo dir casillas ms` |
| `jefe-ataque` | Embiste | `patron hondo casillas ms` |
| `jefe-choca` | Topa con un muro | `contra` |
| `jefe-expuesto` | Queda mareado | `ms` |
| `jefe-cerco` | El cuerpo lo rodea | `ms` |
| `jefe-golpe` | Pierde una losa | `fase restante` |
| `jefe-se-libra` | Se acaba la ocasión | |
| `jefe-fase` · `jefe-se-hunde` | Vuelve bajo tierra | `fase` |
| `jefe-acierto` | Ha golpeado a la serpiente | |
| `jefe-derrota` | Queda libre y se abre la trampilla | |
| `cola-perdida` | El golpe cuesta cola | `piel` (segmentos) |

En el encuentro, `manzana` llega sin `monedas`.

## Progresión

| `id` | Cuándo | Datos | Qué se ve | Vibración |
|---|---|---|---|---|
| `linaje-despierta` | Una carta despierta un linaje o lo lleva a su plenitud; sale justo después de `carta-elegida` | `id rango x y` | 120 a 1080 ms: su color recorre el cuerpo de la cabeza a la cola y su emblema sube; con rango 2, segunda onda | 14-40-22 |
| `hito-cobrado` | Se cobra un hito, fuera de la partida | `id` | la medalla se hunde, brilla y suelta rayos, 480 ms | 16-40-24 |

Los efectos de Hondón y de los topillos viven en `dibujo/efectosHondon.js` y `dibujo/efectosTopillo.js`: se suman a `Efectos` con `sumarEventos`.

## Topillos y bajada

Los topillos (`src/game/encuentros/topillo.js`) avisan con `topillo-asoma`, `topillo-corre`, `topillo-choca` (`contra`), `topillo-mareado` (`ms`), `topillo-rodeado` y `topillo-huye` (`asustado`). Todos llevan `x y`.

`descenso` sale cuando la serpiente empieza a bajar por la trampilla; `nivel-superado`, al pisarla, y conserva `bono`. `descenso` lleva además `siguiente`, el nivel al que se va; falta si espera un jefe o un descanso. Si en ese nivel cambia el tramo, la transición enseña el lugar.
