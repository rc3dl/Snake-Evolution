"""Celebración al cobrar un hito. Usa las piezas de generar_efectos.py.

    python herramientas/generar_cobro.py [carpeta]

Crea cobro-hito.png: 6 cuadros de 64 × 64 en fila. El centro (la medalla) queda libre.
"""
import math
import sys
from pathlib import Path

from PIL import Image

from generar_efectos import Cuadro, azar

ORO = ('#fff6d0', '#ffcb62', '#d99a2b', '#8a5a1c')


def cobro():
    cuadros = []
    for f in range(6):
        c = Cuadro(64, 64)
        if f < 4:
            for k in range(12):
                largo = (5, 10, 9, 5)[f] - (k % 2) * 3
                desde = (15, 17, 21, 25)[f]
                if largo > 0:
                    c.pua(k * math.tau / 12, desde, min(31, desde + largo), (5, 5, 3, 2)[f], ORO[(0, 0, 1, 2)[f]])
        for k in range(8):
            ang = (k + .5) * math.tau / 8 + azar(k, 21) * .3
            d = (15, 20, 24, 27, 29, 30)[f]
            t = (2, 3, 3, 3, 2, 1)[f]
            c.caja(round(32 + math.cos(ang) * d - t / 2), round(32 + math.sin(ang) * d - t / 2), t, t, ORO[(0, 0, 1, 1, 2, 3)[f]])
        cuadros.append(c)
    return cuadros


if __name__ == '__main__':
    carpeta = Path(sys.argv[1] if len(sys.argv) > 1 else 'src/assets/interfaz')
    hoja = Image.new('RGBA', (384, 64))
    for f, c in enumerate(cobro()):
        hoja.paste(c.img, (f * 64, 0))
    hoja.save(carpeta / 'cobro-hito.png', optimize=True)
