"""Suelos, muros, adornos, emblemas y derrumbe de cada bioma."""
from lapiz import *
from paletas import BIOMAS

T = 16
DECO = 4  # fotogramas de los adornos


# ------------------------------------------------------------------ suelo
def suelo(id_, tipo, v):
    """tipo 0 = losa A, 1 = losa B. v = variante 0..3; la 0 es la más lisa."""
    junta, a, b, adorno, claro = BIOMAS[id_]["suelo"]
    base = (a, b)[tipo]
    otro = (b, a)[tipo]
    r = Random(f"{id_}{tipo}{v}")
    c = Lienzo(T, T, base)
    if id_ == "pradera":
        for _ in range(3 + v):  # tierra pisada: manchas de 2-4 px
            x, y, w = r.randrange(1, 12), r.randrange(1, 14), r.randrange(2, 5)
            c.caja(x, y, w, 1, otro); c.caja(x + 1, y + 1, max(1, w - 1), 1, otro)
        if v == 2:  # losa hundida
            c.linea(1, 4, 9, 3, junta); c.linea(9, 3, 12, 6, junta); c.linea(12, 6, 11, 13, junta)
            c.linea(2, 5, 8, 4, adorno)
        if v == 3:
            for x, y in ((3, 10), (4, 11), (11, 4), (12, 5)): c.punto(x, y, adorno)
    elif id_ == "raigambre":
        for _ in range(4 + v):  # hojas caídas
            x, y = r.randrange(1, 12), r.randrange(1, 13)
            d = r.choice((1, -1))
            col = junta if r.random() < .5 else otro
            for k in range(3): c.punto(x + k, y + (k * d if d > 0 else 2 + k * d), col); c.punto(x + k + 1, y + (k * d if d > 0 else 2 + k * d), col)
        if v == 2:
            c.linea(0, 11, 5, 9, adorno); c.linea(5, 9, 10, 11, adorno); c.linea(10, 11, 15, 8, adorno)
            c.linea(0, 12, 5, 10, junta); c.linea(5, 10, 10, 12, junta); c.linea(10, 12, 15, 9, junta)
        if v == 3:
            c.caja(4, 5, 3, 1, adorno); c.caja(5, 6, 3, 1, adorno); c.caja(10, 11, 2, 1, adorno)
    elif id_ == "cisterna":
        c.caja(0, 15, 16, 1, junta); c.caja(15, 0, 1, 16, junta)
        c.caja(0, 0, 15, 1, b); c.caja(0, 0, 1, 15, b)
        if v == 1: c.caja(3, 3, 9, 1, otro); c.caja(3, 11, 9, 1, otro); c.caja(3, 3, 1, 9, otro); c.caja(11, 3, 1, 9, otro)
        if v == 2:  # rombo de mosaico
            for k in range(4):
                for s in (1, -1):
                    c.punto(7 + s * k, 4 + k, adorno); c.punto(7 + s * k, 10 - k, adorno)
            c.caja(6, 6, 3, 3, adorno)
        if v == 3: c.linea(3, 0, 6, 5, junta); c.linea(6, 5, 5, 9, junta); c.linea(5, 9, 9, 14, junta)
    elif id_ == "osario":
        for _ in range(3 + v * 2):  # polvo y grava
            x, y = r.randrange(1, 14), r.randrange(1, 14)
            c.caja(x, y, 2, 1, otro); c.punto(x, y + 1, junta)
        if v == 2: c.caja(4, 9, 6, 1, adorno); c.caja(3, 8, 2, 1, adorno); c.caja(9, 10, 2, 1, adorno); c.caja(4, 10, 5, 1, junta)
        if v == 3:
            for k in range(5): c.punto(5 + k, 6 - (k in (1, 2, 3)), adorno); c.punto(6 + k, 7 - (k in (1, 2, 3)), junta)
    elif id_ == "fragua":
        c.caja(0, 15, 16, 1, junta); c.caja(15, 0, 1, 16, junta)
        if v in (1, 3):  # chapa estriada
            for y in (3, 7, 11):
                for x in (2, 6, 10):
                    s = (x // 4 + y // 4) % 2
                    c.punto(x + (0 if s else 2), y, adorno if v == 3 else otro); c.punto(x + 1, y + 1, adorno if v == 3 else otro); c.punto(x + (2 if s else 0), y + 2, adorno if v == 3 else otro)
        if v == 2:
            for x, y in ((2, 2), (12, 2), (2, 12), (12, 12)): c.caja(x, y, 2, 2, junta); c.punto(x, y, adorno)
    elif id_ == "refugio":
        for y in (0, 8):
            c.caja(0, y + 7, 16, 1, junta)
            x = (5 if y else 12) if v % 2 else -9
            c.caja(x, y, 1, 7, junta)
            c.caja(r.randrange(0, 8), y + r.randrange(2, 5), r.randrange(4, 8), 1, otro)
        if v == 2: c.caja(6, 3, 4, 1, junta); c.caja(5, 4, 1, 1, junta); c.caja(10, 4, 1, 1, junta); c.caja(6, 5, 4, 1, junta)
        if v == 1: c.punto(11, 2, adorno); c.punto(14, 2, adorno); c.punto(4, 11, adorno); c.punto(7, 11, adorno)
    return c


# ------------------------------------------------------------------ muros
CARA = 6
RECORTE = {"pradera": 1, "raigambre": 4, "cisterna": 1, "osario": 3, "fragua": 2, "refugio": 1}


def muro(id_, mask, v):
    """mask: 1 arriba, 2 derecha, 4 abajo, 8 izquierda (hay muro vecino)."""
    n, e, s, o = (bool(mask & k) for k in (1, 2, 4, 8))
    C, osc, cara, med, canto, brillo = BIOMAS[id_]["muro"]
    ac = BIOMAS[id_]["acento"]
    r = Random(f"{id_}{v}")
    rr = Random(f"{id_}{v}{mask}")
    c = Lienzo(T, T)
    q = RECORTE[id_]
    alto = T if s else T - CARA  # hasta dónde llega la tapa

    def fuera(x, y, alt=T):
        dx = [k for ab, k in ((o, x), (e, T - 1 - x)) if not ab]
        dy = [k for ab, k in ((n, y), (s, alt - 1 - y)) if not ab]
        if id_ == "raigambre" or id_ == "osario":
            return any(hypot(max(0, q - a), max(0, q - b)) > q + .3 for a in dx for b in dy)
        return any(a + b < q for a in dx for b in dy)

    def d_borde(x, y):
        return min([99] + [k for ab, k in ((n, y), (e, T - 1 - x), (s, alto - 1 - y), (o, x)) if not ab])

    # Cara frontal
    if not s:
        for y in range(alto - 3, T):
            for x in range(T):
                if not fuera(x, y): c.punto(x, y, cara if y < T - 2 else osc)
        if id_ in ("pradera", "refugio"):
            for x in ((3, 11) if v else (7, 14)): c.caja(x, alto, 1, 5, osc)
            c.caja(0 if o else 1, T - 1, T - (not o) - (not e), 1, C)
        elif id_ == "raigambre":
            for x in range(1, 15, 3): c.caja(x + rr.randrange(2), alto, 1, rr.randrange(3, 6), osc)
        elif id_ == "cisterna":
            c.caja(0, alto + 1, T, 1, med); c.caja(0, T - 2, T, 1, ac[0]); c.caja(0, T - 1, T, 1, C)
            c.caja(7 if v else 15, alto, 1, 5, osc)
            if v: c.caja(11, alto + 2, 1, 3, ac[1])
        elif id_ == "osario":
            for x in range(0, 16, 4): c.caja(x + 1, alto, 2, 4, med); c.caja(x + 1, alto + 3, 2, 1, cara); c.caja(x, alto, 1, 6, osc); c.caja(x + 3, alto, 1, 6, osc)
        elif id_ == "fragua":
            for x in range(0, 16, 4): c.caja(x, alto, 1, 6, C); c.caja(x + 1, alto, 1, 4 - (x // 4 + v) % 2, med)
        for y in range(alto, T):
            if not o and c.lleno(0, y): c.punto(0, y, med if y < T - 2 else cara)
            if not e and c.lleno(15, y): c.punto(15, y, osc)
        for y in range(T):
            for x in range(T):
                if fuera(x, y): c.p[x, y] = (0, 0, 0, 0)

    # Tapa
    for y in range(alto):
        for x in range(T):
            if fuera(x, y, alto if not s else T): continue
            d = d_borde(x, y)
            luz = (not n and y == d) or (not o and x == d)
            col = med
            if id_ == "raigambre":  # corteza que sigue el borde: lee como raíz gruesa
                onda = d + (1 if (x * 3 + y * 5 + v * 4) % 11 < 3 else 0)
                col = {0: canto if luz else cara, 1: canto if luz else med, 2: med, 3: cara, 4: med, 5: canto if luz else med, 6: cara}.get(onda, cara if ((x + (1 if y % 8 > 4 else 0)) % 5 == 0 if (n or s) and not (e and o) else (y + (1 if x % 8 > 4 else 0)) % 5 == 0) else med)
            c.punto(x, y, col)
    if id_ in ("pradera", "refugio"):
        # Losas irregulares
        for x in range(T):
            c.lleno(x, 7) and c.punto(x, 7, cara)
        xs = (4, 11) if v else (10, 6)
        for y in range(0, 7): c.lleno(xs[0], y) and c.punto(xs[0], y, cara)
        for y in range(8, alto): c.lleno(xs[1], y) and c.punto(xs[1], y, cara)
        for x, y, w in ((xs[0] + 2, 3, 3), (1, 5, 2), (xs[1] - 4, 9, 3)):
            for k in range(w): c.lleno(x + k, y) and y < alto and c.punto(x + k, y, canto if v else cara)
    elif id_ == "cisterna":
        c.caja(15, 0, 1, alto, cara); s and c.caja(0, 15, T, 1, cara)
        c.caja(0, 0, 15, 1, canto); c.caja(0, 0, 1, alto - (1 if s else 0), canto)
        h = alto
        c.caja(3, 3, 10, h - 6, cara); c.caja(4, 4, 9, h - 7, med)
        if v:
            c.caja(4, 4, 8, h - 8 if s else 2, ac[1]); c.caja(4, 4, 8, 1, ac[0]); c.punto(5, 5, ac[2]); c.caja(5, 5, 2, 1, ac[2])
            if s: c.caja(6, 7, 4, 1, ac[0]); c.caja(6, 9, 4, 1, ac[2])
    elif id_ == "osario":
        # Vértebra por casilla, unida a sus vecinas: un muro es un espinazo.
        for y in range(alto):
            for x in range(T):
                if c.lleno(x, y): c.punto(x, y, osc if d_borde(x, y) else cara)
        cy = alto / 2
        horizontal = (e or o) and not (n or s)
        for ab, bx in ((o, 0), (e, 10)):
            if ab: c.caja(bx, cy - 2, 6, 4, cara); c.caja(bx, cy - 2, 6, 1, med)
        if n: c.caja(6, 0, 4, 6, cara); c.caja(6, 0, 1, 6, med)
        if s: c.caja(6, 10, 4, 6, cara); c.caja(6, 10, 1, 6, med)
        ry = 4.6 if not s else 5.4
        c.elipse(8, cy, 5.4, ry, cara)
        c.elipse(7.6, cy - .5, 4.8, ry - .7, med)
        c.elipse(7, cy - 1.2, 3.6, ry - 2, canto)
        for k in range(3): c.punto(5 + k, cy - ry + 1.6, brillo)
        c.elipse(8, cy + .3, 1.8, 1.5, osc); c.caja(7, cy - 1, 2, 1, C)
        # apófisis
        for sx in (1, 14) if not horizontal else ():
            c.caja(sx - (sx > 8), cy - 1, 2, 2, med)
        if horizontal:
            for sx in (3, 12): c.caja(sx, 1, 1, 2, canto); c.caja(sx, alto - 3, 1, 2, med)
    elif id_ == "fragua":
        c.caja(15, 0, 1, alto, osc); s and c.caja(0, 15, T, 1, osc)
        for x in range(1, 14):
            for y in range(1, alto - 1):
                if (x + y * 2 + v * 3) % 13 == 0: c.punto(x, y, cara); c.punto(x + 1, y, cara)
        for x, y in ((2, 2), (12, 2), (2, alto - 4), (12, alto - 4)):
            if c.lleno(x, y): c.caja(x, y, 2, 2, osc); c.punto(x, y, brillo)
        if v:
            c.caja(0 if o else 1, alto // 2 - 1, T - (not o) - (not e), 2, ac[0]); c.caja(0 if o else 1, alto // 2 - 1, T - (not o) - (not e), 1, ac[1])
            c.punto(7, alto // 2 - 1, ac[2]); c.punto(8, alto // 2 - 1, ac[2])
    # Cantos: luz arriba e izquierda, sombra abajo y derecha
    if id_ not in ("raigambre", "osario"):
        for y in range(alto):
            for x in range(T):
                if not c.lleno(x, y): continue
                arriba = not n and (y == 0 or not c.lleno(x, y - 1))
                izq = not o and (x == 0 or not c.lleno(x - 1, y))
                if arriba: c.punto(x, y, brillo); c.lleno(x, y + 1) and c.punto(x, y + 1, canto)
                elif izq: c.punto(x, y, canto)
                elif not e and (x == 15 or not c.lleno(x + 1, y)): c.punto(x, y, cara)
    elif id_ == "raigambre":
        if not n:
            for x in range(3, 13):
                if (x + v * 2) % 7 < 4: c.punto(x, 0 if c.lleno(x, 0) else 1, brillo)
        if v and d_borde(8, 5) >= 3:
            c.elipse(8, 5.5, 2.6, 1.8, osc); c.elipse(8, 5.2, 1.6, 1, cara)
    if not s and id_ != "osario":
        for x in range(T): c.lleno(x, alto - 1) and c.punto(x, alto - 1, canto if id_ in ("cisterna", "fragua") else med)
    # Vegetación y restos
    if id_ == "pradera" and not n:
        x = 0 if o else 1
        while x < (16 if e else 15):
            w = rr.randrange(2, 6)
            if rr.random() < (.75 if v else .5):
                for k in range(w):
                    if x + k < (16 if e else 15):
                        c.punto(x + k, 0, ac[2] if k % 3 == 1 else ac[1]); c.punto(x + k, 1, ac[1])
                        if k % 2: c.punto(x + k, 2, ac[0])
            x += w + rr.randrange(1, 4)
    if id_ == "pradera" and not s and v:
        x = rr.randrange(3, 11); c.caja(x, alto - 1, 2, 3, ac[1]); c.punto(x, alto + 2, ac[0]); c.punto(x + 1, alto - 1, ac[2])
    if id_ == "raigambre" and not s and not v and o:
        for x, h in ((3, 2), (6, 1)):  # repisas de hongos
            c.caja(x, alto - 1 + h, 3, 1, ac[2]); c.caja(x, alto + h, 3, 1, ac[1])
    return c


def rincon(id_, k):
    """Esquina interior: el vecino en diagonal falta. k: 0 NO, 1 NE, 2 SE, 3 SO."""
    C, osc, cara, med, canto, brillo = BIOMAS[id_]["muro"]
    c = Lienzo(T, T)
    if k == 0: c.caja(0, 0, 1, 2, canto); c.caja(0, 0, 2, 1, brillo)
    if k == 1: c.caja(15, 0, 1, 2, cara); c.caja(14, 0, 1, 1, canto)
    if k == 2: c.caja(15, 10, 1, 6, osc); c.caja(14, 15, 2, 1, osc)
    if k == 3: c.caja(0, 10, 1, 6, cara); c.caja(0, 14, 1, 2, osc)
    return c


# ------------------------------------------------------------------ adornos (4 fotogramas)
def adorno(id_, n, f):
    s, m, a = BIOMAS[id_]["suelo"], BIOMAS[id_]["muro"], BIOMAS[id_]["acento"]
    c = Lienzo(T, T)
    vai = (0, 1, 0, -1)[f]
    if id_ == "pradera":
        if n == 0:  # mata
            for x, h, col in ((3, 4, s[4]), (5, 7, a[0]), (7, 5, s[4]), (9, 8, a[0]), (11, 4, s[4])):
                for k in range(h): c.caja(x + (vai if k > h * .6 else 0), 13 - k, 1 if k > h - 3 else 2, 1, col if k < h - 2 else s[4])
        if n == 1:  # flores pálidas
            for x, y in ((4, 9), (10, 6), (9, 11)):
                c.caja(x, y + 2, 1, 3, a[0]); c.caja(x - 1 + vai * (y < 8), y, 3, 1, s[4]); c.caja(x + vai * (y < 8), y - 1, 1, 3, s[4]); c.punto(x + vai * (y < 8), y, "#6f7a58")
        if n == 2: c.elipse(8, 9, 5, 3.6, s[3]); c.elipse(7, 8, 3.6, 2.2, s[4]); c.caja(4, 12, 8, 1, s[0])
    if id_ == "raigambre":
        if n == 0:  # setas que respiran
            for x, y, w in ((5, 8, 5), (10, 11, 3)):
                c.caja(x - 1 + w // 2, y, 2, 4, s[4]); c.caja(x - 1, y - 2, w, 2, a[0]); c.caja(x, y - 3, w - 2, 1, a[0]); c.punto(x + 1 + (f == 1), y - 2, a[1] if f % 2 else s[4])
        if n == 1:  # hojas
            for x, y, d in ((4, 5, 1), (9, 9, -1), (6, 12, 1)):
                for k in range(4): c.caja(x + k + (vai if n and k == 3 else 0), y + (k * d) // 2, 2, 1, s[4] if k % 3 else s[3])
        if n == 2:
            c.linea(1, 13, 6, 8, s[3], 2); c.linea(6, 8, 14, 6, s[3], 2); c.linea(2, 12, 6, 7, s[4]); c.linea(7, 7, 13, 5, s[4])
    if id_ == "cisterna":
        if n == 0:  # gota y onda
            R = (0, 2, 4, 6)[f]
            if R:
                for k in range(40):
                    t = k * pi / 20; c.punto(8 + R * cos(t), 8 + R * .7 * sin(t), s[4] if f < 3 else s[3])
            else: c.caja(7, 7, 2, 2, s[4])
        if n == 1:  # verdín
            for x, y in ((3, 4), (5, 6), (4, 9), (9, 10), (11, 8)): c.caja(x, y, 3, 2, a[0]); c.punto(x + 1, y, s[4])
        if n == 2:
            for y in (4, 8):
                for x in (4, 8): c.caja(x, y, 3, 3, s[3] if (x + y) % 8 else s[4])
    if id_ == "osario":
        if n == 0:  # fuego fatuo
            y = 7 - (0, 1, 2, 1)[f]
            c.elipse(8, y + 1, 2.2, 2.6, a[0]); c.caja(7, y, 2, 3, a[1]); c.punto(7 + f % 2, y - 3, a[0]); c.caja(6, 13, 4, 1, s[0])
        if n == 1:  # hueso
            c.linea(4, 10, 11, 6, s[4], 2); c.caja(2, 10, 3, 2, s[4]); c.caja(3, 12, 2, 1, s[4]); c.caja(11, 4, 2, 2, s[4]); c.caja(13, 6, 1, 2, s[4]); c.linea(5, 12, 12, 8, s[0])
        if n == 2:  # escama gigante
            for k in range(5): c.caja(3 + k, 5 + k, 10 - 2 * k, 1, s[3])
            c.caja(3, 4, 10, 1, s[4]); c.caja(4, 3, 8, 1, s[4])
    if id_ == "fragua":
        if n == 0:  # respiradero con vapor
            c.caja(3, 10, 10, 4, s[0]); [c.caja(x, 11, 1, 2, s[4]) for x in (4, 6, 8, 10)]; c.caja(3, 9, 10, 1, s[3])
            for k in range(2):
                y = 7 - ((f + k * 2) % 4) * 2; c.caja(6 + k * 2, y, 2, 1, s[3]); c.punto(7 + k, y - 1, s[3])
        if n == 1:
            c.linea(3, 12, 11, 5, s[4], 2); c.caja(9, 3, 5, 3, s[3]); c.caja(9, 3, 5, 1, s[4])
        if n == 2:
            for t in range(8): c.caja(7 + round(5 * cos(t * pi / 4)), 7 + round(5 * sin(t * pi / 4)), 2, 2, s[3])
            c.elipse(8, 8, 4.5, 4.5, s[3]); c.elipse(8, 8, 2, 2, s[0]); c.linea(5, 5, 8, 4, s[4])
    if id_ == "refugio":
        if n == 0:  # farol
            c.caja(5, 5, 6, 8, m[0]); c.caja(6, 6, 4, 5, ("#cf6a1c", "#f09a34", "#cf6a1c", "#a8482f")[f]); c.caja(7, 7, 2, 3, "#ffcb62"); c.caja(6, 3, 4, 2, m[2]); c.caja(4, 13, 8, 1, s[0])
        if n == 1: c.elipse(8, 9, 5, 4, "#5b3520"); c.elipse(8, 8, 4, 3, "#7f4d2b"); c.caja(6, 4, 4, 3, "#5b3520"); c.caja(6, 6, 4, 1, a[2])
        if n == 2: c.caja(3, 4, 10, 9, "#5b3520"); c.caja(3, 4, 10, 1, "#ab763f"); c.caja(3, 8, 10, 1, "#1a0e08"); c.caja(7, 7, 2, 3, a[2])
    return c


# ------------------------------------------------------------------ emblemas de suelo, 48 × 48
CALAVERA = [  # mitad izquierda, vista desde arriba: morro abajo
    "............aaaaaaaa", "........aaaabbbbbbbb", "......aabbbbbbbbbbbb", "....aabbbbbbbbbbbbba", "...abbbbbbbbbbbbbbba",
    "..abbbbbbbbbbbbbbbba", "..abbbbbbbbbbbbbbbbb", ".abbbbbbbbbbbbbbbbbb", ".abbbb....bbbbbbbbbb", ".abbb......abbbbbbbb",
    ".abb........abbbbbbb", ".abb........abbbbbbb", ".aabb......aabbbbbbb", "..abbb....aabbbbbbbb", "..aabbbbaaabbbbbbbbb",
    "...aabbbbbbbbbbbbbba", "....abbbbbbbbbbbbbba", "....aabbbbbbbbbbbbba", ".....abbbbbbbbbbbbbb", ".....aabbbbbbbbbbbbb",
    "......abbbbbbbbbbbbb", "......abbbbbbb..bbbb", "......aabbbbbb..bbbb", ".......abbbbbbbbbbbb", ".......aabbbbbbbbbbb",
    "........aabbbbbbbbbb", "........bbaabbbbbbbb", "........bb..aaaaaaaa", "........bb..bb..bb..", ".........b..bb..bb..", ".........b...b...b.."]


def emblema(id_):
    s = BIOMAS[id_]["suelo"]
    N = 48
    c = Lienzo(N, N)
    r = Random(id_ + "e")
    for y in range(N):
        for x in range(N):
            dx, dy = x + .5 - 24, y + .5 - 24
            d, t = hypot(dx, dy), atan2(dy, dx)
            col = None
            if id_ in ("pradera", "cisterna"):  # serpiente enroscada
                esp = ((d - 4) / 7.8 - t / (2 * pi)) % 1
                if 4 < d < 19.5: col = s[3] if esp < .7 else None if id_ == 'cisterna' else s[0]
                if col == s[3] and .2 < esp < .5 and int((t + pi) * (1.5 + d / 5)) % 2 == 0: col = s[4]
                if 20.5 < d < 23.5: col = s[3] if int((t + pi) * 6) % 6 else s[0]
                if d <= 4: col = s[4] if d > 1.6 else s[0]
            if id_ == "raigambre" and d < 21 + 2 * sin(t * 5) + sin(t * 11):  # tocón: anillos
                k = d + 1.2 * sin(t * 3 + 1)
                col = "#4a362b" if int(k / 2) % 2 else s[2]
                if d > 19 + 2 * sin(t * 5): col = s[3] if dx + dy < 0 else s[0]
                if abs(sin(t * 2.5 + .6)) < .07 and d > 5: col = s[0]
            if id_ == "fragua":
                diente = 20 + (3 if int((t + pi) / (2 * pi) * 24) % 2 else 0)
                if 15 < d < diente: col = s[3] if dx + dy > -12 else s[4]
                if 12 < d <= 13: col = s[3]
                if 5 < d <= 12 and abs(sin(t * 3)) < 1.6 / d * 2: col = s[3]
                if 3 < d <= 6: col = s[4] if dx + dy < 0 else s[3]
            if id_ == "refugio" and d < 22:
                col = {0: "#5a231a", 1: "#5a231a", 2: "#4a3120", 3: "#6a4a2e", 4: "#4a1c16", 5: "#4a1c16", 6: "#5a231a"}[int(d / 3.3)]
                if int(d / 3.3) == 3 and int((t + pi) * 8) % 2: col = "#5a231a"
                if d > 20.5 and int((t + pi) * 20) % 2: col = None
            if col: c.punto(x, y, col)
    if id_ == "osario":
        pal = {"a": s[4], "b": s[3]}
        c.texto(4, 8, CALAVERA, pal); c.texto(24, 8, CALAVERA, pal, espejo=True)
        for y in range(8, 39):
            for x in range(4, 44):
                if not c.lleno(x, y) and 14 < y < 24 and (6 < x < 17 or 31 < x < 42): c.punto(x, y, s[0])
        c.linea(24, 10, 24, 18, s[0])
    # Desgaste: faltan trozos, para que no parezca un sello recién puesto
    if id_ in ("pradera", "cisterna", "fragua"):
        if id_ == "cisterna":  # teselas
            for y in range(0, N, 3):
                for x in range(N): c.p[x, y] = (0, 0, 0, 0)
            for x in range(0, N, 3):
                for y in range(N): c.p[x, y] = (0, 0, 0, 0)
        for _ in range(7):
            x, y, R = r.randrange(N), r.randrange(N), r.randrange(2, 6)
            for yy in range(N):
                for xx in range(N):
                    if hypot(xx - x, (yy - y) * 1.4) < R: c.p[xx, yy] = (0, 0, 0, 0)
    return c


# ------------------------------------------------------------------ derrumbe
M4 = 64  # los mantos se repiten cada 4 casillas: no se ve la retícula


def escombro(id_):
    """Piedras y tierra caídas, 64 × 64, continuo por los cuatro lados."""
    C, osc, cara, med, canto, brillo = BIOMAS[id_]["muro"]
    r = Random("esc" + id_)
    tierra = ("#2c1c12", "#4a301d", "#69482d", "#8a6540")
    propia = (osc, cara, med, canto)
    c = Lienzo(M4, M4, "#170e09")
    piezas = [(r.randrange(M4), r.randrange(M4), r.randrange(4, 7), r.random()) for _ in range(150)]
    piezas += [(r.randrange(M4), r.randrange(M4), r.randrange(8, 14), r.random()) for _ in range(20)]
    for x, y, w, q in piezas:
        h = max(3, round(w * .7))
        pal = propia if q < (.5 if w > 7 else .2) else tierra
        for yy in range(-1, h + 1):
            for xx in range(-1, w + 1):
                k = min(xx, w - 1 - xx) + min(yy, h - 1 - yy)
                if k < (0 if min(xx, yy, w - 1 - xx, h - 1 - yy) < 0 else 1): continue
                borde = xx in (-1, w) or yy in (-1, h)
                col = "#170e09" if borde else pal[0] if yy >= h - 1 or xx == w - 1 else pal[3] if yy == 0 else pal[2] if yy < h * .55 else pal[1]
                c.punto((x + xx) % M4, (y + yy) % M4, col)
    if id_ == "raigambre":
        for k in range(3):
            for x in range(M4):
                y = 10 + k * 21 + 4 * sin(x * 2 * pi / M4 + k) + 2 * sin(x * 6 * pi / M4)
                for d, col in ((-1, canto), (0, med), (1, cara), (2, osc)): c.punto(x, (y + d) % M4, col)
    return c


def lava(id_, f):
    """Lava lenta con placas de costra, 64 × 64, continua y en bucle de 4 fotogramas."""
    costra = {"cisterna": ("#1c1a22", "#403846"), "osario": ("#221512", "#503328"), "fragua": ("#120e10", "#3a2622")}[id_]
    calor = ("#8a260e", "#ad3512", "#c94a18", "#e8722a")
    ph, k = f * pi / 2, 2 * pi / M4
    r = Random("lava" + id_)
    focos = [(r.randrange(M4), r.randrange(M4), r.randrange(6, 12)) for _ in range(9)]
    c = Lienzo(M4, M4)
    def placa(x, y):
        def d(a, b, R):
            dx, dy = (x - a + 32) % 64 - 32, (y - b + 32) % 64 - 32
            return hypot(dx * .8, dy * 1.2) / R + .16 * sin(atan2(dy, dx) * 5 + a)
        o = sorted(d(*q) for q in focos)
        return o[0] < 1 and o[1] - o[0] > .14  # una junta viva separa las placas
    for y in range(M4):
        for x in range(M4):
            w = sin(k * x * 2 + 1.3 * sin(k * y * 2 + ph)) + sin(k * y * 4 + 1.1 * sin(k * x * 3 - ph))
            col = calor[0] if w < -1.1 else calor[1] if w < .5 else calor[2] if w < 1.55 else calor[3]
            if placa(x, y): col = costra[0] if placa(x, y - 1) else costra[1]
            elif placa(x, y - 1): col = calor[3]
            c.punto(x, y, col)
    return c


def parche(id_, tipo, v):
    """Segundo suelo del bioma: aparece en manchas y deja ver el primero por los huecos."""
    junta, a, b, ad, cl = BIOMAS[id_]["suelo"]
    ac = BIOMAS[id_]["acento"]
    r = Random(f"par{id_}{tipo}{v}")
    c = Lienzo(T, T)
    if id_ in ("pradera", "osario"):  # losas viejas entre la hierba o el polvo
        base = {"pradera": ("#2b3f37", "#30463c", "#486253"), "osario": ("#3a3840", "#403e46", "#5b5760")}[id_]
        for x, y, w, h in (((0, 0, 9, 7), (10, 0, 6, 9), (0, 8, 6, 8), (7, 10, 9, 6)) if v % 2 else ((0, 0, 6, 10), (7, 0, 9, 6), (7, 7, 9, 9), (0, 11, 6, 5))):
            if v > 1 and r.random() < .3: continue
            c.caja(x, y, w, h, base[tipo]); c.caja(x, y, w - 1, 1, base[2]); c.caja(x, y + h - 1, w, 1, junta); c.caja(x + w - 1, y, 1, h, junta); c.punto(x, y, junta)
    elif id_ == "raigambre":  # musgo
        col = ("#33371f", "#394024")[tipo]
        c.caja(0, 0, 16, 16, col)
        for _ in range(7): c.caja(r.randrange(14), r.randrange(15), r.randrange(2, 4), 1, ("#475027", "#2a2c1a")[r.random() < .4])
    elif id_ == "cisterna":  # mosaico menudo
        for y in range(0, 16, 4):
            for x in range(0, 16, 4):
                if r.random() < .12: continue
                c.caja(x, y, 3, 3, (("#1f4450", "#234b57")[tipo], ad, "#1c3c4c")[(x // 4 + y // 4 + (r.random() < .2)) % 3])
    elif id_ == "fragua":  # rejilla
        c.caja(0, 0, 15, 15, junta)
        for x in range(1, 15, 3): c.caja(x, 1, 1, 13, ad)
        c.caja(0, 0, 15, 1, ad); c.caja(0, 7, 15, 1, ad); c.caja(0, 14, 15, 1, a)
    return c


def labio(id_, v):
    """Frente que avanza hacia arriba, 16 × 6. Se gira 90° para los otros sentidos."""
    esLava = id_ in ("cisterna", "osario", "fragua")
    pal = ("#ffedb0", "#ff9a3c", "#b83c16") if esLava else ("#e8b878", "#b0834f", "#5a3a20")
    c = Lienzo(T, 6)
    r = Random(f"labio{v}")
    for x in range(T):
        h = 3 + round(1.4 * sin(x * pi / 8 + v * 1.6) + (0 if esLava else r.choice((-1, 0, 0, 1))))
        y = max(0, 5 - h)
        c.punto(x, y, pal[0]); c.caja(x, y + 1, 1, 1, pal[1]); c.caja(x, y + 2, 1, 6, pal[2])
    return c


def grieta(nivel, v):
    """Fisura que cruza la casilla de lado a lado; al subir el nivel se abre y se ramifica."""
    c = Lienzo(T, T)
    r = Random(f"g{v}")
    y = 7 + r.randrange(3)
    ramas = [(4 + r.randrange(2), -1), (10 + r.randrange(2), 1), (7, 1), (13, -1)][:nivel * 2]
    for x in range(T):
        if x % 2 == 0: y += r.choice((-1, 0, 1))
        y = max(4, min(11, y)) if 1 < x < 13 else (y + 8) // 2 if abs(y - 8) > 1 else 8
        c.caja(x, y, 1, 1 + (nivel > 0 and 2 < x < 13) + (nivel > 1), "#07080a")
        for rx, d in ramas:
            if x == rx:
                xx, yy = x, y
                for _ in range(3 + nivel * 2):
                    yy += d; xx += r.choice((-1, 0, 0, 1)); c.caja(xx, yy, 1 + (nivel > 1), 1, "#07080a")
    return c


# ------------------------------------------------------------------ luz ambiental, 320 × 320, tonos planos
def luz(id_):
    W = 320
    c = Lienzo(W, W)
    r = Random(id_ + "luz")
    fr = lambda x, y: sin(x / 23 + sin(y / 31) * 1.7) + sin(y / 19 + sin(x / 27) * 1.9)
    manchas = [(r.randrange(W), r.randrange(W), r.randrange(18, 46)) for _ in range(13)]
    for y in range(W):
        for x in range(W):
            gx, gy = x // 2 * 2, y // 2 * 2  # escalones de 2 px: borde de pixel art
            luzv = None
            if id_ == "pradera":  # luna en diagonal entre columnas
                k = (gx + gy * .55) % 150
                luzv = ("#9fc8c0", 20) if 18 < k < 62 else ("#9fc8c0", 10) if 10 < k < 70 else None
            if id_ == "raigambre":  # claros entre ramas
                d = min(hypot(gx - a, (gy - b) * 1.2) / R + .12 * sin(atan2(gy - b, gx - a) * 5) for a, b, R in manchas)
                luzv = ("#d8c878", 22) if d < .6 else ("#d8c878", 11) if d < 1 else None
            if id_ == "cisterna":  # reflejos del agua
                q = abs(fr(gx, gy))
                luzv = ("#7fd0c8", 24) if q < .07 else ("#7fd0c8", 11) if q < .2 else None
            if id_ == "osario":  # un pozo de luz en el centro
                d = hypot(gx - 160, (gy - 150) * 1.1)
                luzv = ("#cbb8d0", 16) if d < 70 else ("#cbb8d0", 8) if d < 110 else None
            if id_ == "fragua":  # resplandor desde las paredes
                d = min(gx, gy, W - 1 - gx, W - 1 - gy) + 5 * sin((gx + gy) / 13)
                luzv = ("#d99a52", 20) if d < 14 else ("#d99a52", 10) if d < 34 else None
            if id_ == "refugio":
                d = hypot(gx - 160, gy - 160)
                luzv = ("#ffcb62", 26) if d < 60 else ("#ffcb62", 14) if d < 105 else None
            # Esquinas en sombra, por escalones
            e = hypot(gx - 160, gy - 160) + 9 * sin(atan2(gy - 160, gx - 160) * 13) + 5 * sin(atan2(gy - 160, gx - 160) * 29)
            if e > 205 and not (id_ == "fragua" and luzv): c.punto(x, y, "#040607", 90)
            elif e > 184 and not (id_ == "fragua" and luzv): c.punto(x, y, "#040607", 55)
            elif luzv: c.punto(x, y, *luzv)
    return c
