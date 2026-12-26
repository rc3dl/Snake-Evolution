"""Utilidades mínimas de pixel art sobre Pillow. Sin suavizado y sin colores fuera de paleta."""
from math import hypot, sin, cos, atan2, pi
from random import Random
from PIL import Image

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def rgb(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


class Lienzo:
    """Imagen RGBA con escritura recortada: pintar fuera no falla ni desborda."""

    def __init__(self, w, h, fondo=None):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), rgb(fondo) + (255,) if fondo else (0, 0, 0, 0))
        self.p = self.im.load()

    def punto(self, x, y, c, a=255):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.p[x, y] = rgb(c) + (a,)

    def caja(self, x, y, w, h, c, a=255):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                self.punto(xx, yy, c, a)

    def lleno(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h and self.p[x, y][3] > 0

    def linea(self, x0, y0, x1, y1, c, grosor=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1):
            x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
            self.caja(x - (grosor - 1) // 2, y - (grosor - 1) // 2, grosor, grosor, c)

    def elipse(self, cx, cy, rx, ry, c, si=None):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 and (not si or si(x, y)):
                    self.punto(x, y, c)

    def texto(self, x, y, filas, paleta, espejo=False):
        """Dibujo escrito con letras: cada letra es un píxel; el punto es transparente."""
        for j, fila in enumerate(filas):
            for i, ch in enumerate(fila[::-1] if espejo else fila):
                if ch in paleta:
                    self.punto(x + i, y + j, paleta[ch])

    def contorno(self, c):
        """Contorno exterior de 1 px (4 vecinos) alrededor de lo pintado."""
        borde = [(x, y) for y in range(self.h) for x in range(self.w) if not self.lleno(x, y)
                 and any(self.lleno(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in borde:
            self.punto(x, y, c)

    def pegar(self, otro, x, y):
        self.im.alpha_composite(otro.im if isinstance(otro, Lienzo) else otro, (int(x), int(y)))
        self.p = self.im.load()


def tono(rampa, v, x=0, y=0, trama=False):
    """Elige un tono de la rampa con v de 0 a 1; con trama mezcla dos vecinos sin crear colores."""
    v = max(0, min(len(rampa) - 1.001, v * (len(rampa) - 1)))
    if not trama:
        return rampa[int(v + .5)]
    i = int(v)
    return rampa[i + ((v - i) * 16 > BAYER[y % 4][x % 4] + .5)]
