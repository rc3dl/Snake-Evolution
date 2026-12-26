"""Hoja de efectos del tablero, en pixel art a tamaño real (1 px de arte = 1 px del búfer).

    python herramientas/generar_efectos.py [carpeta]

Crea efectos.png y efectos.json. Cada animación es una fila: el JSON dice su `y`,
ancho, alto, número de fotogramas y cuánto dura cada uno. Sin suavizado ni
transparencias parciales: un píxel está o no está.
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image

RAMPAS = {  # del más claro al más oscuro
    'jugo': ('#ffedd8', '#ffb08a', '#f07848', '#9a3a1c'),
    'oro': ('#fff6d0', '#ffcb62', '#f0b541', '#8f6d2f'),
    'cristal': ('#f2fdff', '#9ce8f2', '#5ad1e6', '#2a7f8e'),
    'proteccion': ('#f2fdff', '#b4e4ea', '#7fc4cf', '#3a7480'),
    'trampilla': ('#f6ecff', '#d9c2ff', '#b48cff', '#6a3fc0'),
    'marfil': ('#ffffff', '#fbf3da', '#e6d8b0', '#8d7f60'),
    'golpe': ('#ffffff', '#fff0c8', '#ffcb62', '#a8603a'),
    'tierra': ('#cfc3a0', '#a39a7c', '#726f5c', '#474a40'),
    'ceniza': ('#c4c4c0', '#94979a', '#666c72', '#40464c'),
    'piedra': ('#d2dad0', '#a3b0aa', '#6f7f7e', '#3a474a'),
}
ROCA = ('#d0a271', '#a87b4f', '#7a5236', '#4a2f1e', '#241710')
LAVA = ('#ffedb0', '#ffb347', '#f0801f', '#c4441a', '#6e1f10')
MADERA = ('#d6a262', '#ab763f', '#7f4d2b', '#5b3520', '#1a0e08')


def rgb(texto):
    return tuple(int(texto[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def azar(n, semilla=0):
    v = math.sin((n + 1) * 91.7 + semilla * 37.3) * 9973
    return v - math.floor(v)


class Cuadro:
    def __init__(self, ancho, alto):
        self.img = Image.new('RGBA', (ancho, alto))
        self.w, self.h = ancho, alto

    def punto(self, x, y, color):
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((x, y), rgb(color) if color else (0, 0, 0, 0))

    def caja(self, x, y, w, h, color):
        for j in range(int(h)):
            for i in range(int(w)):
                self.punto(math.floor(x) + i, math.floor(y) + j, color)

    def bola(self, cx, cy, r, color):
        for y in range(self.h):
            for x in range(self.w):
                if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r:
                    self.punto(x, y, color)

    def rombo(self, cx, cy, r, color):
        for y in range(self.h):
            for x in range(self.w):
                if abs(x + .5 - cx) + abs(y + .5 - cy) <= r:
                    self.punto(x, y, color)

    def aro(self, r, grosor, color, corte=None):
        cx, cy = self.w / 2, self.h / 2
        for y in range(self.h):
            for x in range(self.w):
                dx, dy = x + .5 - cx, y + .5 - cy
                if r - grosor < math.hypot(dx, dy) <= r:
                    if corte and not corte(math.atan2(dy, dx)):
                        continue
                    self.punto(x, y, color)

    def pua(self, ang, desde, hasta, grosor, color):
        """Rayo que se afina hacia fuera."""
        cx, cy = self.w / 2, self.h / 2
        pasos = max(1, int((hasta - desde) * 2))
        for i in range(pasos + 1):
            t = i / pasos
            r = desde + (hasta - desde) * t
            g = max(1, round(grosor * (1 - t)))
            self.caja(cx + math.cos(ang) * r - g / 2, cy + math.sin(ang) * r - g / 2, g, g, color)


def mordisco(r):
    """Estallido corto al comer: núcleo, rayos y gotas que se alejan."""
    cuadros = []
    for f in range(6):
        c = Cuadro(40, 40)
        if f == 0:
            c.rombo(20, 20, 9, r[1])
            c.rombo(20, 20, 6, r[0])
        if f == 1:
            for k in range(8):
                c.pua(k * math.pi / 4 + .2, 4, 13 if k % 2 else 10, 4, r[1])
            c.bola(20, 20, 6, r[0])
        if f == 2:
            for k in range(8):
                c.pua(k * math.pi / 4 + .2, 8, 15 if k % 2 else 12, 3, r[1 if k % 2 else 2])
        if f >= 2:
            for k in range(9):
                ang = k * math.tau / 9 + azar(k) * .5
                d = (6 + azar(k, 2) * 5) + (f - 1) * (2.6 + azar(k, 3) * 1.4)
                tam = (3, 3, 2, 2)[f - 2] if k % 3 else (4, 3, 3, 2)[f - 2]
                if f == 5 and k % 2:
                    continue
                x, y = 20 + math.cos(ang) * d, 20 + math.sin(ang) * d + (f - 2) ** 2 * .5
                c.caja(x - tam / 2, y - tam / 2, tam, tam, r[min(3, f - 1)])
                if tam > 2:
                    c.caja(x - tam / 2, y - tam / 2, tam - 1, 1, r[max(0, f - 2)])
        cuadros.append(c)
    return cuadros, 42


def anillo(r):
    cuadros = []
    for f, (radio, grosor, tono) in enumerate([(7, 5, 0), (13, 5, 0), (18, 4, 1), (22, 3, 2), (25, 2, 2), (27, 2, 3)]):
        c = Cuadro(56, 56)
        corte = None
        if f >= 4:
            corte = lambda a, f=f: math.sin(a * 8 + f) > (-.2 if f == 4 else .5)
        c.aro(radio, grosor, r[tono], corte)
        if f < 4:
            c.aro(radio - grosor + 1, 1, r[min(3, tono + 2)], corte)
        cuadros.append(c)
    return cuadros, 60


def esquirlas(r):
    """El escudo se parte: ocho trozos de aro que giran y caen."""
    cuadros = []
    for f in range(7):
        c = Cuadro(64, 64)
        if f == 0:
            c.aro(15, 4, r[0])
            c.aro(12, 1, r[2])
        elif f == 1:
            for g in (0, 1, 2):
                c.aro(17 - g, 1, r[g], lambda a: abs(math.sin(a * 4)) > .3)
        else:
            for k in range(8):
                ang = (k + .5) * math.tau / 8
                d = 15 + (f - 1) * (3 + azar(k) * 1.1)
                cx, cy = 32 + math.cos(ang) * d, 32 + math.sin(ang) * d + (f - 2) ** 2 * .45
                giro = ang + math.pi / 2 + (f - 1) * (.5 if k % 2 else -.45)
                largo = (5, 4.5, 3.5, 2.5, 1.5)[f - 2]
                for i in range(-10, 11):
                    t = i / 10
                    g = max(1, (1 - abs(t)) * (4 if f < 5 else 3))
                    c.caja(cx + math.cos(giro) * t * largo - g / 2, cy + math.sin(giro) * t * largo - g / 2, g, g, r[min(3, 1 + f // 3)])
                if f < 5:
                    c.caja(cx - 1, cy - 1, 2, 1, r[0])
        cuadros.append(c)
    return cuadros, 60


def polvo(r):
    """Nubecilla que se abre, sube y se rompe en trozos."""
    cuadros = []
    motas = [(-5, 1, 4.6), (4, 2, 4.2), (0, -2, 5.2), (-9, 3, 2.8), (8, 3, 2.6)]
    for f in range(5):
        c = Cuadro(32, 24)
        crece = (.6, 1, 1.05, .8, .5)[f]
        abre = (.5, 1, 1.3, 1.5, 1.7)[f]
        for tono, dx, dy, k in ((2, 0, 1, 1), (1, -.6, -.6, .72)):
            for x, y, rad in motas:
                c.bola(16 + x * abre + dx, 15 + y - f * 1.2 + dy, rad * crece * k, r[min(3, tono + f // 3)])
        if f >= 3:  # se deshace por dentro
            for x, y, rad in motas:
                c.bola(16 + x * abre + 1, 15 + y - f * 1.2 + 1.5, rad * crece * (.55 if f == 3 else .8), None)
        cuadros.append(c)
    return cuadros, 60


def choque(r):
    cuadros = []
    for f in range(5):
        c = Cuadro(48, 48)
        if f < 3:
            for k in range(8):
                largo = ((12, 7), (21, 13), (23, 15))[f][k % 2]
                desde = (0, 5, 13)[f]
                c.pua(k * math.pi / 4, desde, largo, (8, 7, 4)[f], r[2 if f == 2 else 1])
            if f < 2:
                c.bola(24, 24, (6, 7)[f], r[0])
        else:
            for k in range(8):
                d = (19, 21)[f - 3] - (k % 2) * 5
                a = k * math.pi / 4
                t = (3, 2)[f - 3]
                c.caja(24 + math.cos(a) * d - t / 2, 24 + math.sin(a) * d - t / 2, t, t, r[f - 1])
        cuadros.append(c)
    return cuadros, 46


def brote(r):
    """Destello en cruz: algo valioso acaba de aparecer."""
    cuadros = []
    for f in range(6):
        c = Cuadro(32, 32)
        brazo = (3, 8, 13, 10, 6, 3)[f]
        for eje in range(4):
            c.pua(eje * math.pi / 2, 0, brazo, (3, 5, 4, 3, 2, 1)[f], r[(0, 1, 1, 2, 2, 3)[f]])
        c.rombo(16, 16, (3, 4, 4, 3, 2, 1)[f], r[0])
        if f in (2, 3, 4):
            for x, y in ((6, 8), (25, 6), (24, 25), (7, 24)):
                t = 2 if f == 3 else 1
                c.caja(x - t, y, t * 2 + 1, 1, r[1])
                c.caja(x, y - t, 1, t * 2 + 1, r[1])
        cuadros.append(c)
    return cuadros, 45


def haz(r):
    """Luz que sale de la trampilla al abrirse. La base está a 8 px del borde inferior."""
    cuadros = []
    for f, (ancho, alto) in enumerate([(4, 14), (10, 34), (14, 52), (12, 56), (8, 56), (4, 56)]):
        c = Cuadro(32, 64)
        for j in range(alto):
            y = 55 - j
            t = j / alto
            w = max(1, round(ancho * (1 - t * .45)))
            # Se deshilacha hacia arriba con una trama, sin transparencias.
            for i in range(w):
                x = 16 - w // 2 + i
                if t > .35 + (0 if f < 4 else -.25) and (x + y) % 2:
                    continue
                if t > .7 and (x % 2 or y % 4 == 0):
                    continue
                borde = min(i, w - 1 - i)
                c.punto(x, y, r[0] if borde >= w * .3 and f < 4 else r[1] if borde > 0 else r[2])
        for k in range(5):
            y = 50 - ((k * 11 + f * 9) % 46)
            c.caja(16 + (-1 if k % 2 else 1) * (6 + k) - 1, y, 2, 2, r[1])
        cuadros.append(c)
    return cuadros, 80


def roca(variante):
    """Una piedra cae en su casilla. Cae poco: no debe
    parecer que invade la fila de delante, que todavía es segura. 16 × 40."""
    cuadros = []
    for f in range(6):
        c = Cuadro(16, 40)
        alto = (9, 6, 2, 0, 1, 0)[f]
        sombra = (4, 6, 8, 0, 0, 0)[f]
        if sombra:
            c.caja(8 - sombra / 2, 33, sombra, 3, '#0a0807')
            c.caja(9 - sombra / 2, 32, sombra - 2, 5, '#0a0807')
        plano = 2 if f == 3 else 0
        w, h = (14, 13) if variante == 0 else (15, 11) if variante == 1 else (12, 14)
        w, h = w + plano, h - plano
        x, y = 8 - w // 2, 38 - h - alto
        c.caja(x + 2, y, w - 4, h, ROCA[4])
        c.caja(x, y + 2, w, h - 4, ROCA[4])
        c.caja(x + 1, y + 1, w - 2, h - 2, ROCA[4])
        c.caja(x + 2, y + 1, w - 4, h - 2, ROCA[2])
        c.caja(x + 1, y + 2, w - 2, h - 4, ROCA[2])
        c.caja(x + 1, y + h - 4, w - 2, 2, ROCA[3])
        c.caja(x + 2, y + h - 2, w - 4, 1, ROCA[3])
        c.caja(x + 2, y + 1, w - 5, 2, ROCA[0])
        c.caja(x + 1, y + 2, 2, h - 7, ROCA[1])
        c.caja(x + w // 2, y + 4, 2, 3, ROCA[3])
        if f in (3, 4):
            d = 0 if f == 3 else 2
            for lado in (-1, 1):
                c.caja(8 + lado * (6 + d) - 1, 35 - d, 2, 2, ROCA[0])
        cuadros.append(c)
    return cuadros, 42


def ola():
    """La lava sube a una casilla nueva. 16 × 28, apoyada abajo."""
    cuadros = []
    for f in range(6):
        c = Cuadro(16, 28)
        alto = (4, 10, 16, 18, 17, 16)[f]
        for x in range(16):
            onda = round(math.sin((x + f * 3) * math.tau / 16) * (1, 2, 3, 2, 1, 0)[f])
            tope = 28 - alto - onda
            for y in range(max(0, tope), 28):
                h = y - tope
                c.punto(x, y, LAVA[0] if h < 2 else LAVA[1] if h < 4 else LAVA[2] if h < 8 else LAVA[3])
        if 1 < f < 5:
            for k in range(3):
                c.caja(2 + k * 5, 28 - alto - (3, 6, 2)[(k + f) % 3], 2, 2, LAVA[1])
        cuadros.append(c)
    return cuadros, 44


def viga():
    """Puntal que se clava. 16 × 24, con la punta abajo."""
    cuadros = []
    for f in range(5):
        c = Cuadro(16, 24)
        baja = (-7, -2, 2, 0, 0)[f]
        c.caja(4, 2 + baja, 8, 20, MADERA[4])
        c.caja(5, 3 + baja, 6, 18, MADERA[2])
        c.caja(5, 3 + baja, 2, 18, MADERA[1])
        c.caja(10, 3 + baja, 1, 18, MADERA[3])
        c.caja(7, 8 + baja, 1, 6, MADERA[3])
        c.caja(2, 1 + baja, 12, 5, MADERA[4])
        c.caja(3, 2 + baja, 10, 3, MADERA[1])
        c.caja(3, 2 + baja, 10, 1, MADERA[0])
        if f in (2, 3):
            for lado in (-1, 1):
                c.caja(8 + lado * (4 + f) - 1, 20 - (f - 2) * 3, 2, 2, RAMPAS['tierra'][1])
        cuadros.append(c)
    return cuadros, 45


ANIMACIONES = {
    'mordisco-manzana': mordisco(RAMPAS['jugo']),
    'mordisco-oro': mordisco(RAMPAS['oro']),
    'mordisco-cristal': mordisco(RAMPAS['cristal']),
    'anillo-oro': anillo(RAMPAS['oro']),
    'anillo-marfil': anillo(RAMPAS['marfil']),
    'anillo-trampilla': anillo(RAMPAS['trampilla']),
    'esquirlas-escudo': esquirlas(RAMPAS['proteccion']),
    'esquirlas-piedra': esquirlas(RAMPAS['piedra']),
    'polvo-meadow': polvo(RAMPAS['tierra']),
    'polvo-cave': polvo(RAMPAS['ceniza']),
    'choque': choque(RAMPAS['golpe']),
    'brote-oro': brote(RAMPAS['oro']),
    'brote-cristal': brote(RAMPAS['cristal']),
    'brote-manzana': brote(RAMPAS['jugo']),
    'haz-trampilla': haz(RAMPAS['trampilla']),
    'roca-0': roca(0),
    'roca-1': roca(1),
    'roca-2': roca(2),
    'ola-lava': ola(),
    'viga': viga(),
}


def guardar(animaciones, salida, nombre):
    """Una fila por animación, y su ficha al lado."""
    ancho = max(sum(c.w for c in cuadros) for cuadros, _ in animaciones.values())
    alto = sum(cuadros[0].h for cuadros, _ in animaciones.values())
    hoja = Image.new('RGBA', (ancho, alto))
    filas = []
    y = 0
    for clave, (cuadros, ms) in animaciones.items():
        w, h = cuadros[0].w, cuadros[0].h
        for i, c in enumerate(cuadros):
            hoja.paste(c.img, (i * w, y))
        ficha = {'y': y, 'w': w, 'h': h, 'n': len(cuadros), 'ms': ms, 'ancla': [w // 2, h // 2]}
        filas.append(f'  "{clave}": {json.dumps(ficha)}')
        y += h
    colores = len(hoja.getcolors(1 << 20))
    hoja.quantize(min(256, colores), dither=0).save(salida / f'{nombre}.png', optimize=True)
    (salida / f'{nombre}.json').write_text('{\n' + ',\n'.join(filas) + '\n}\n', encoding='utf-8')
    print(f'{nombre}: {ancho}×{alto}, {colores} colores, {len(filas)} animaciones')


if __name__ == '__main__':
    guardar(ANIMACIONES, Path(sys.argv[1] if len(sys.argv) > 1 else 'src/assets/sprites'), 'efectos')
