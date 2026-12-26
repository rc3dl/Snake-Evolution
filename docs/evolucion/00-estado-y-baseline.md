# 00 · Estado y línea base (25-12-2026)

Punto de partida de la evolución visual y de game feel. Todo lo de aquí se ejecutó sobre
`f502e55` (= `origin/main`, versión 1.1.0) antes de tocar nada.

## Confirmado

- Repositorio limpio, sin cambios locales. `central-brain` en `2a0585e`, con dos archivos
  de Obsidian modificados por el usuario que no se tocan.
- `npm run probar`: 113 de 113. `npm run lint` y `npm run build`: sin errores.
- Compilado: 383 kB de JS (127 kB gzip), 52 kB de CSS, 156 kB de imágenes y 33 kB de letras.
- No existía ningún sistema de jefes. Los seis aspectos eran solo paletas. El tablero tenía
  dos suelos casi iguales.
- El código posterior a la auditoría del 25-12-2026 ya resuelve sus hallazgos K-01 a K-24
  (hay una prueba por cada uno).

## Diagnóstico visual

| Pantalla | Estado |
|---|---|
| Campamento | Buen nivel: guardiana, rótulo y repisa tienen carácter. El fuego es un disco quieto. |
| Cartas, pausa, resultados, tienda | Coherentes con «piedra, madera y pergamino». |
| **Tablero** | **Muy por debajo del resto**: suelo casi negro y plano, muros iguales en los diez niveles, pradera y cueva apenas se distinguen, cabeza de 16 px sin gesto y cuerpo hecho de rectángulos. |
| Respuesta | Comer, subir de combo, abrir la salida o morir casi no se ven: un número flotante y un sonido. |
| Aspectos | Están al final de la tienda y se diferencian solo por el color. |

Conclusión: el esfuerzo va primero al tablero, que es donde se pasa el tiempo.

Defecto técnico visible: el búfer de 320 px se ampliaba a un tamaño cualquiera sin suavizar
(×1,75 en un teléfono típico), así que unos píxeles salían más anchos que otros.

## Medida de dibujo

`npm run capturar -- <carpeta> --medir`. Chrome de escritorio con la CPU frenada seis veces.
**Sirve para comparar versiones; no es un teléfono.**

| Escena | Dibujar un fotograma (mediana / p95) | Fotograma (mediana / p95) |
|---|---|---|
| Pradera tranquila | 2,3 / 5,9 ms | 16,7 / 100 ms |
| Cueva cargada | 16,8 / 24,3 ms | 17,2 / 66,7 ms |

La escena cargada ya se comía el presupuesto de 16,7 ms solo dibujando.

## Herramientas disponibles

Python 3.15 con Pillow y NumPy, Node 24, Chrome (Playwright global), SDK de Android con
emulador. Sin Aseprite ni teléfono físico. Capturas con `herramientas/capturar.mjs`, que usa
siempre la misma semilla para poder comparar.

## Pendiente de verificar en todo el trabajo

Teléfonos reales, auriculares, llamadas, batería y personas jugando.

## La misma medida al terminar (26-12-2026)

Antes de añadir la guía del cerco, que se calcula una vez por paso y no por fotograma.

| Escena | Dibujar un fotograma (mediana / p95) | Fotograma (mediana / p95) |
|---|---|---|
| Pradera tranquila | 3,6 / 6,4 ms | 16,7 / 17 ms |
| Cueva cargada | 6,8 / 10,7 ms | 16,7 / 17 ms |

La escena tranquila cuesta 1,3 ms más porque ahora tiene suelo, luz y ambiente; la
cargada, menos de la mitad.
