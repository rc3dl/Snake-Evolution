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

## Medición (100 partidas por perfil)

| Perfil | Victorias del bot |
|---|---|
| Cuenta nueva, elige cartas de valor | 36 % |
| Cuenta nueva, cartas al azar | 40 % |
| Medio árbol | 43 % |
| Árbol completo | 54 % |
| Cuenta nueva, arena | 33 % |
| Árbol completo, arena | 40 % |

- Ningún nivel hace caer más de 20 puntos el avance (el límite era 25).
- Una partida dura de 3 a 5 minutos y da de 3.000 a 6.400 monedas (mediana). El árbol
  entero cuesta unas 37.500.
- Entre el 65 y el 73 % del tiempo se está jugando. **El objetivo era 75 % y no se
  alcanza** con el bot, que además elige carta en 2,5 s fijos.

## Dificultad adaptativa

Se mueve como mucho un paso por nivel y solo entre niveles. Cambia cuánto se complica
el mapa, el ritmo del derrumbe y las filas seguras; nunca tu velocidad. No actúa en
retos ni con una semilla elegida.

## Falta

Que jueguen **personas**. Cinco partidas de gente que no conozca el juego dirán más que
otras mil del bot: apunta en qué nivel mueren y si saben explicar por qué.
