"""Efectos de Hondón y de sus crías, los topillos. Usa las mismas piezas que generar_efectos.py.

    python herramientas/generar_efectos_hondon.py [carpeta]

Crea efectos-hondon y efectos-topillo (.png y .json), con el mismo formato.
El rojo queda para la marca de peligro del suelo; el violeta, para la trampilla.
"""
import math
import sys
from pathlib import Path

from generar_efectos import RAMPAS, Cuadro, azar, guardar

TIERRA = ('#cfa873', '#a87b4f', '#7a5236', '#543524', '#38231a')
PIEDRA = ('#d2dad0', '#a9b8b1', '#5b6b6c', '#2f3b3e')
MARFIL = RAMPAS['marfil']
TRAMPILLA = RAMPAS['trampilla']


def terron(c, x, y, t, rampa, forma=0):
    """Trozo irregular con canto claro y sombra: se lee como volumen a 3 px."""
    if t < 4:
        x, y = round(x - t / 2), round(y - t / 2)
        c.caja(x, y, t, t, rampa[2])
        if t > 1:
            c.caja(x, y, t, 1, rampa[1])
        return
    w, h = t + (forma % 3) - 1, t - (forma % 2) * 2
    x, y = round(x - w / 2), round(y - h / 2)
    # Cada forma pierde esquinas distintas: roto, no cuadrado.
    muerde = [(1 + (forma >> k & 1)) * (2 if t > 7 else 1) for k in range(4)]
    dentro = lambda i, n: (0 <= i < w and 0 <= n < h and i + n >= muerde[0] and (w - 1 - i) + n >= muerde[1]
                           and i + (h - 1 - n) >= muerde[2] and (w - 1 - i) + (h - 1 - n) >= muerde[3])
    for n in range(h):
        for i in range(w):
            if not dentro(i, n):
                continue
            arriba, abajo = dentro(i, n - 1), dentro(i, n + 1)
            lados = dentro(i - 1, n), dentro(i + 1, n)
            tono = 0 if not arriba else len(rampa) - 1 if not abajo or not lados[1] else 1 if not lados[0] or n < 2 else 2
            c.punto(x + i, y + n, rampa[tono])


def tierra_sale():
    """Corona de tierra al salir o hundirse. El centro queda libre: ahí está él."""
    cuadros = []
    for f in range(7):
        c = Cuadro(96, 96)
        for k in range(22):
            ang = k * math.tau / 22 + azar(k) * .22
            d = 23 + (0, 5, 10, 14, 17, 19, 20)[f] * (.7 + azar(k, 1) * .5)
            alto = math.sin(min(1, f / 4) * math.pi) * (5 + azar(k, 2) * 6)
            t = ((5, 6, 6, 5, 4, 3, 2) if k % 3 else (6, 8, 7, 6, 5, 3, 2))[f]
            if f > 4 and k % 2:
                continue
            terron(c, 48 + math.cos(ang) * d, 48 + math.sin(ang) * d - alto, t, TIERRA, k)
        cuadros.append(c)
    return cuadros, 50


def surco():
    """Tierra que levanta a su paso. 32 × 32."""
    cuadros = []
    for f in range(5):
        c = Cuadro(32, 32)
        for k in range(7):
            ang = k * math.tau / 7 + azar(k, 4)
            d = 3 + f * (1.6 + azar(k, 5))
            t = (6, 6, 5, 3, 2)[f] - (k % 2)
            if t > 1:
                terron(c, 16 + math.cos(ang) * d, 16 + math.sin(ang) * d - math.sin(f / 4 * math.pi) * 3, t, TIERRA, k)
        cuadros.append(c)
    return cuadros, 52


def impacto():
    """Choque de frente, mirando a la derecha: abanico que rebota hacia atrás. 64 × 80."""
    cuadros = []
    for f in range(6):
        c = Cuadro(64, 80)
        px = 50  # línea del golpe
        if f < 3:
            for k in range(9):
                ang = math.pi / 2 + (k + .5) * math.pi / 9
                desde, hasta = ((2, 16), (8, 30), (20, 36))[f]
                hasta -= 6 * (k % 2)
                for i in range(int((hasta - desde) * 2)):
                    r = desde + i / 2
                    g = max(1, round((7, 6, 3)[f] * (1 - i / 2 / (hasta - desde))))
                    c.caja(px + math.cos(ang) * r * .8 - g / 2, 40 + math.sin(ang) * r * 1.1 - g / 2, g, g, MARFIL[0 if f < 2 else 2])
        if f > 0:
            for k in range(13):
                ang = math.pi / 2 + (k + .5) * math.pi / 13 + (azar(k, 6) - .5) * .3
                d = 8 + f * (5 + azar(k, 7) * 2)
                t = (0, 7, 7, 6, 4, 2)[f] - k % 3
                if t > 1:
                    terron(c, px + math.cos(ang) * d * .8, 40 + math.sin(ang) * d * 1.1 + max(0, f - 3) ** 2, t, TIERRA if k % 3 else PIEDRA, k)
        cuadros.append(c)
    return cuadros, 50


def cerco():
    """El cuerpo aprieta: un aro que se cierra. 96 × 96."""
    cuadros = []
    for f, (r, g, tono) in enumerate([(46, 2, 2), (42, 3, 1), (37, 4, 0), (32, 4, 0), (28, 3, 1), (25, 2, 2)]):
        c = Cuadro(96, 96)
        c.aro(r, g, MARFIL[tono], (lambda a: math.sin(a * 12) > -.2) if f in (0, 5) else None)
        if 0 < f < 5:
            c.aro(r + 2, 1, MARFIL[3], lambda a: math.sin(a * 12) > 0)
        cuadros.append(c)
    return cuadros, 60


def losa_rota():
    """La losa salta en ocho pedazos grandes. Es su herida: debe verse de lejos. 112 × 112."""
    cuadros = []
    for f in range(8):
        c = Cuadro(112, 112)
        if f < 2:
            for k in range(8):
                c.pua(k * math.pi / 4 + .39, (6, 16)[f], (26, 40)[f] - 6 * (k % 2), (10, 7)[f], MARFIL[f])
        for k in range(10):
            ang = k * math.tau / 10 + azar(k, 8) * .4
            d = (10, 18, 26, 33, 38, 42, 45, 46)[f] * (.8 + azar(k, 9) * .35)
            y = 56 + math.sin(ang) * d - math.sin(min(1, f / 6) * math.pi) * 12 + max(0, f - 5) * 2
            t = ((13, 14, 14, 13, 11, 9, 6, 3) if k % 2 else (8, 10, 10, 9, 7, 5, 3, 2))[f]
            terron(c, 56 + math.cos(ang) * d, y, t, PIEDRA, k * 3 + 1)
        cuadros.append(c)
    return cuadros, 58


def libre():
    """La trampilla se queda en el suelo, abierta: aro y rayos violetas. 112 × 112."""
    cuadros = []
    for f in range(8):
        c = Cuadro(112, 112)
        r = (8, 18, 28, 36, 42, 47, 51, 54)[f]
        corte = (lambda a, f=f: math.sin(a * 10 + f) > (-.1 if f == 5 else .5)) if f > 4 else None
        c.aro(r, (7, 7, 6, 5, 4, 3, 2, 2)[f], TRAMPILLA[(0, 0, 1, 1, 2, 2, 2, 2)[f]], corte)
        if f < 5:
            for k in range(8):
                c.pua(k * math.pi / 4, r + 1, min(55, r + 14 - (k % 2) * 6), 3, TRAMPILLA[1])
        for k in range(10):
            ang = k * math.tau / 10 + .3
            c.caja(56 + math.cos(ang) * (r - 9), 56 + math.sin(ang) * (r - 9) - f * 2, 2 + (f < 5), 2 + (f < 5), TRAMPILLA[0 if k % 2 else 1])
        cuadros.append(c)
    return cuadros, 70


def oido():
    """Dos arcos cortos hacia la derecha: el ruido que él oye. 32 × 32."""
    cuadros = []
    for f in range(5):
        c = Cuadro(32, 32)
        for paso, tono in ((0, 1), (-2, 2)):
            r = 5 + (f + paso) * 2.6
            if r > 3:
                c.aro(r, 2, MARFIL[tono if f < 4 else 3], lambda a: abs(a) < .75)
        cuadros.append(c)
    return cuadros, 70


def resoplido():
    """Dos bocanadas hacia la derecha tras acertar. 40 × 32."""
    cuadros = []
    for f in range(5):
        c = Cuadro(40, 32)
        for lado in (-1, 1):
            for k in range(3):
                x = 6 + f * 5 + k * 4
                r = (3, 4, 4.5, 3.5, 2)[f] - k * .7
                if r > 1:
                    c.bola(x, 16 + lado * (5 + f * 1.2) + 1, r, TIERRA[1])
                    c.bola(x, 16 + lado * (5 + f * 1.2), r * .75, RAMPAS['tierra'][0])
        cuadros.append(c)
    return cuadros, 65


ANIMACIONES = {
    'hondon-tierra': tierra_sale(),
    'hondon-surco': surco(),
    'hondon-impacto': impacto(),
    'hondon-cerco': cerco(),
    'hondon-losa': losa_rota(),
    'hondon-libre': libre(),
    'hondon-oido': oido(),
    'hondon-resoplido': resoplido(),
}


# Topillos: los mismos gestos en una casilla. Quien los aprende aquí, reconoce los de Hondón.
def topillo_tierra():
    """Tierra al asomar o esconderse. 40 × 40, con el centro libre."""
    cuadros = []
    for f in range(6):
        c = Cuadro(40, 40)
        for k in range(11):
            ang = k * math.tau / 11 + azar(k, 11) * .3
            d = 7 + (0, 3, 5, 7, 8, 9)[f] * (.7 + azar(k, 12) * .5)
            t = (3, 4, 4, 3, 2, 1)[f] - (k % 3 == 0)
            if t > 0 and not (f > 3 and k % 2):
                terron(c, 20 + math.cos(ang) * d, 20 + math.sin(ang) * d - math.sin(min(1, f / 4) * math.pi) * (3 + azar(k, 13) * 3), t, TIERRA, k)
        cuadros.append(c)
    return cuadros, 50


def topillo_impacto():
    """Su choque, mirando a la derecha: el abanico de Hondón a un tercio. 32 × 32."""
    cuadros = []
    for f in range(5):
        c = Cuadro(32, 32)
        if f < 3:
            for k in range(5):
                ang = math.pi / 2 + (k + .5) * math.pi / 5
                desde, hasta = ((1, 6), (4, 11), (8, 13))[f]
                for i in range((hasta - desde) * 2):
                    r = desde + i / 2
                    g = 2 if f < 2 and r < desde + 3 else 1
                    c.caja(24 + math.cos(ang) * r * .9, 16 + math.sin(ang) * r, g, g, MARFIL[0 if f < 2 else 2])
        if f > 0:
            for k in range(6):
                ang = math.pi / 2 + (k + .5) * math.pi / 6
                d = 4 + f * 2.6
                terron(c, 24 + math.cos(ang) * d, 16 + math.sin(ang) * d, (0, 3, 3, 2, 1)[f], TIERRA, k)
        cuadros.append(c)
    return cuadros, 50


def topillo_aro(abre):
    """Se abre al marearse y se cierra al rodearlo, como en Hondón. 48 × 48."""
    cuadros = []
    radios = (9, 12, 15, 17, 18) if abre else (22, 19, 16, 13, 11)
    for f, r in enumerate(radios):
        c = Cuadro(48, 48)
        c.aro(r, (1, 2, 2, 2, 1)[f], MARFIL[(2, 1, 0, 1, 2)[f]], (lambda a: math.sin(a * 8) > -.2) if f in (0, 4) else None)
        cuadros.append(c)
    return cuadros, 60


TOPILLO = {
    'topillo-tierra': topillo_tierra(),
    'topillo-impacto': topillo_impacto(),
    'topillo-mareo': topillo_aro(True),
    'topillo-cerco': topillo_aro(False),
}

if __name__ == '__main__':
    carpeta = Path(sys.argv[1] if len(sys.argv) > 1 else 'src/assets/sprites')
    guardar(ANIMACIONES, carpeta, 'efectos-hondon')
    guardar(TOPILLO, carpeta, 'efectos-topillo')
