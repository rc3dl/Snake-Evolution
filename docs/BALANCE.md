# Balance

Todos los números están en `src/game/config.js` y `src/game/tree.js`. Para medir un
cambio:

```powershell
npm run simular 100
```

El simulador juega con el motor real y un 5 % de despistes. **Sirve para comparar
ajustes entre sí; no dice cómo le irá a una persona**: ve todo el tablero, no se
asusta y no se aburre.

## Qué fallaba antes de la 1.1.0

El objetivo de valor crecía mucho más deprisa que la serpiente: sin suerte con las
cartas los niveles 5 y 6 eran un muro, y el mismo bot ganaba entre el 0 y el 1 % de
las partidas. El árbol subía de precio todo a la vez y algunas mejoras perjudicaban.

## Qué cambió

- Cada nivel pide un cuerpo: 10, 16, 22, 29, 36, 44, 52, 60, 68 y 76 segmentos sin
  cartas; con buenas cartas, menos, hasta un mínimo de 7 a 45.
- Una carta cada 5 manzanas. Cuenta atrás de 2 s en el primer nivel y 0,8 s después.
- Mejorar un nodo del árbol solo encarece ese nodo. Al migrar se devuelve en monedas
  la diferencia con los precios antiguos.
- Nodo nuevo **Cimientos** (el derrumbe avanza más despacio) y **Paso suave** ya no
  perjudica: frena también el derrumbe.
- Cofres en los niveles 3, 6 y 10, con premio conocido. Las otras cinco reliquias
  salen de hitos.

## La 1.2.1 no cambia el balance (26-12-2026)

Mismas semillas antes y después de quitar los tirones; partidas ganadas, en %:

| Perfil | Partidas | 1.2.0 | 1.2.1 |
|---|---|---|---|
| Nueva, al azar | 400 | 44 | 47 |
| Nueva, elige valor | 400 | 49 | 48 |
| Nueva, sin despistes | 400 | 54 | 55 |
| Mitad del árbol | 400 | 50 | 47 |
| Árbol completo | 200 | 53 | 50 |
| Árbol completo, arena | 200 | 43 | 43 |
| Nueva, arena | 200 | 32 | 37 |
| Nueva, mapas clásicos | 200 | 44 | 39 |

Suben y bajan sin dirección, dentro del azar de la muestra.

## Medición de la 1.2.0 (200 partidas por perfil, 26-12-2026)

| Perfil | Victorias del bot | Vence a Hondón |
|---|---|---|
| Cuenta nueva, elige cartas de valor | 51 % | 172 de 172 |
| Cuenta nueva, cartas al azar | 43 % | 155 de 155 |
| Medio árbol | 50 % | 174 de 175 |
| Árbol completo | 53 % | 188 de 188 |
| Cuenta nueva, arena | 32 % | 176 de 176 |
| Árbol completo, arena | 43 % | 180 de 181 |

- Con 200 partidas, dos cifras que se separan menos de unos 10 puntos pueden ser la misma.
- Ningún nivel hace caer más de 21 puntos el avance (el límite es 25).
- Una partida dura de 4 a 6,5 minutos (mediana) y da de 3.500 a 6.600 monedas.
- Entre el 71 y el 78 % del tiempo se está jugando; el objetivo era 75 %.
- **El árbol completo apenas gana más que una cuenta nueva** (53 frente a 51 %). En la
  1.1.0 eran 54 y 36 %. Antes de subir la dificultad hay que ver a personas.

**Qué cuesta Hondón.** Mismas 400 semillas, cuenta nueva que elige valor: la 1.1.0 gana el
43 %; la 1.2.0 sin jefe, el 48 %; con el primer Hondón, donde chocar acababa la partida,
el 40 %. Con la regla actual el bot ya no pierde ante él. Si a las personas también les
queda fácil, se sube `golpe` en `encuentros/hondon.js`.

## Dificultad adaptativa

Se mueve como mucho un paso por nivel y solo entre niveles. Cambia cuánto se complica
el mapa, el ritmo del derrumbe y las filas seguras; nunca tu velocidad. No actúa en
retos ni con una semilla elegida.

## Falta

Que jueguen **personas**. Cinco partidas de gente que no conozca el juego dirán más que
otras mil del bot: apunta en qué nivel mueren y si saben explicar por qué.
