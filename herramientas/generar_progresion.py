"""Dibuja las piezas de la progresión: medallas, pedestal y nichos del vestidor.

Uso:  python herramientas/generar_progresion.py     (necesita Pillow)
Resultado: src/assets/interfaz/*.png, a 1x. La pantalla los escala siempre por enteros.

medallas.png  32 × 32 por casilla. Columnas: pendiente, lista para cobrar, lograda.
              Filas: camino (losa redonda), dominio (escudo), hallazgo (rombo), brasa (llama).
              El icono de 16 × 16 va centrado encima, en (8, 8).
pedestal.png  96 × 34: donde posa la serpiente en el vestidor. El suelo útil es y = 9.
nicho*.png    24 × 24, marcos de 8 para border-image, como los de generar_interfaz.py.
"""
from math import hypot

from PIL import Image

from generar_interfaz import BRASA, MADERA, PIEDRA, guardar, lienzo, rgb

ORO = ["#3a2408", "#7a4c14", "#b8801f", "#f0b541", "#ffdc7a"]
ESTADOS = {
    # contorno, sombra, cara, luz, fondo donde va el icono
    "pendiente": (PIEDRA[0], PIEDRA[1], PIEDRA[3], PIEDRA[4], "#161e20"),
    "lista": (BRASA[0], BRASA[1], BRASA[3], BRASA[5], "#4a1e0a"),
    "lograda": (ORO[0], ORO[1], ORO[2], ORO[4], "#1d2f2a"),
}


def forma(familia, x, y):
    """Distancia al borde (positiva dentro), en píxeles, de la silueta de cada familia."""
    cx, cy = x - 15.5, y - 15.5
    if familia == "camino":
        return 15.4 - hypot(cx, cy)
    if familia == "hallazgo":
        # Rombo de puntas cortadas: el icono cabe entero dentro.
        return min((18.8 - abs(cx) - abs(cy)) * 0.75, 15.4 - abs(cx), 15.4 - abs(cy))
    if familia == "dominio":
        lado = 14.5 - max(0, cy - 4) * 1.05
        return min(lado - abs(cx), cy + 15.4, 15.6 - cy)
    # brasa: gota de fuego con tres puntas arriba.
    puntas = 15.4 - min(abs(cx) * 1.5, abs(abs(cx) - 9.5) * 1.6 + 4)
    return min(14.6 - hypot(cx, max(0, cy - 1)), puntas + cy + 0.5, 15.4 - cy)


def medallas():
    im = lienzo(96, 128)
    p = im.load()
    for fila, familia in enumerate(("camino", "dominio", "hallazgo", "brasa")):
        for col, (contorno, sombra, cara, luz, fondo) in enumerate(ESTADOS.values()):
            for y in range(32):
                for x in range(32):
                    d = forma(familia, x, y)
                    if d < 0:
                        continue
                    arriba = (x - 15.5) + (y - 15.5) * 1.4 < 0
                    if d < 1:
                        c = contorno
                    elif d < 2:
                        c = luz if arriba else sombra
                    elif d < 3.4:
                        c = cara
                    elif d < 4.4:
                        c = sombra if arriba else luz if col else cara
                    else:
                        c = fondo
                    p[col * 32 + x, fila * 32 + y] = rgb(c) + (255,)
    guardar(im, "medallas")


def pedestal():
    ancho, alto = 96, 34
    im = lienzo(ancho, alto)
    p = im.load()

    def fila(y, x0, x1, c, izq=None, der=None):
        for x in range(x0, x1 + 1):
            p[x, y] = rgb(izq if izq and x <= x0 + 1 else der if der and x >= x1 - 1 else c) + (255,)

    # Tapa elíptica por escalones, canto y tambor con tres rombos tallados.
    for y in range(14):
        medio = int(47 * (1 - ((y - 6.5) / 7.2) ** 2) ** 0.5)
        borde = y in (0, 13)
        fila(y, 48 - medio, 47 + medio, PIEDRA[0] if borde else PIEDRA[3], PIEDRA[0], PIEDRA[0])
        if not borde and medio > 8:
            fila(y, 48 - medio + 6, 47 + medio - 6, PIEDRA[4] if y < 7 else PIEDRA[3])
    for y in range(7, 19):  # canto de la tapa
        for x in range(1, 95):
            if p[x, y][3] == 0:
                medio = int(47 * max(0.0, 1 - ((y - 5 - 6.5) / 7.2) ** 2) ** 0.5)
                if 48 - medio <= x <= 47 + medio:
                    p[x, y] = rgb(PIEDRA[1]) + (255,)
    for y in range(17, 31):
        x0, x1 = 16, 79
        for x in range(x0, x1 + 1):
            if p[x, y][3] and y < 19:
                continue
            c = PIEDRA[4] if x == x0 + 1 else PIEDRA[1] if x > 66 else PIEDRA[2]
            if x in (x0, x1) or y == 30:
                c = PIEDRA[0]
            for cx in (30, 48, 66):
                r = abs(x - cx) + abs(y - 24)
                if r == 4:
                    c = PIEDRA[0]
                elif r < 4:
                    c = BRASA[3] if r < 2 else BRASA[2]
            p[x, y] = rgb(c) + (255,)
    for y in range(30, 34):
        fila(y, 10, 85, PIEDRA[0] if y in (30, 33) else PIEDRA[3] if y == 31 else PIEDRA[2], PIEDRA[0], PIEDRA[0])
    guardar(im, "pedestal")


def nichos():
    """Hornacina con arco: una por aspecto. `puesto` lleva el canto de brasa."""
    for nombre, (borde, luz, sombra, fondo) in {
        "nicho": (PIEDRA[0], PIEDRA[4], PIEDRA[3], "#0d1416"),
        "nicho-puesto": (BRASA[0], BRASA[4], BRASA[2], "#1c120c"),
    }.items():
        im = lienzo(24, 24)
        p = im.load()
        for y in range(24):
            for x in range(24):
                dx = min(x, 23 - x)
                # Arco de medio punto en las esquinas de arriba; repisa recta abajo.
                corte = 7 - (49 - (7 - y) ** 2) ** 0.5 if y < 7 else 0
                d = min(dx - corte, y, 23 - y)
                if d < 0:
                    continue
                c = borde if d < 1 else (luz if y < 12 and x < 12 or y > 19 else sombra) if d < 3 else borde if d < 4 else fondo
                p[x, y] = rgb(c) + (255,)
        guardar(im, nombre)


if __name__ == "__main__":
    medallas()
    pedestal()
    nichos()
    print("Progresión generada")
