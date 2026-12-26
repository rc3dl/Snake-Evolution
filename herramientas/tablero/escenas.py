"""Marcos y muros de partida, vistas de cada bioma y campamento por capas."""
import json, sys
from pathlib import Path
from lapiz import *
from paletas import BIOMAS, MATERIALES as M
SAL = Path(sys.argv[1] if len(sys.argv) > 1 else "out2"); SAL.mkdir(exist_ok=True)


def mezcla(a, b, t):
    a, b = rgb(a), rgb(b)
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


# ---------------------------------------------------------------- marco del tablero, 24 × 24, corte 6
def marco(id_):
    C, osc, cara, med, canto, brillo = BIOMAS[id_]["muro"]
    a = BIOMAS[id_]["acento"]
    c = Lienzo(24, 24)
    anillos = [C, canto, med, med, osc, C]
    for y in range(24):
        for x in range(24):
            dx, dy = min(x, 23 - x), min(y, 23 - y)
            d = min(dx, dy)
            if d > 5 or dx + dy < (3 if id_ in ("raigambre", "osario") else 1): continue
            luz = (dy <= dx and y < 12) or (dx < dy and x < 12)
            col = anillos[d]
            if d == 1: col = brillo if luz and dy <= dx else canto if luz else cara
            if d in (2, 3) and not luz: col = cara
            c.punto(x, y, col)
    for sx in (0, 1):
        for sy in (0, 1):
            P = lambda x, y, col: c.punto(23 - x if sx else x, 23 - y if sy else y, col)
            if id_ == "pradera":
                for x, y in ((1, 1), (2, 1), (3, 1), (5, 1), (1, 2), (1, 3), (2, 2)): P(x, y, a[1])
                P(2, 1, a[2]); P(1, 3, a[2]); P(4, 2, a[0]); P(2, 3, a[0])
            if id_ == "raigambre":
                for x, y in ((2, 2), (3, 2), (2, 3), (4, 4), (3, 4), (4, 3)): P(x, y, osc)
                P(3, 3, brillo); P(1, 2, a[1]); P(1, 3, a[2])
            if id_ == "cisterna":
                for x in range(1, 5):
                    for y in range(1, 5): P(x, y, a[1])
                P(1, 1, a[2]); P(2, 1, a[2]); P(1, 2, a[2]); P(4, 4, a[0]); P(3, 4, a[0]); P(4, 3, a[0])
            if id_ == "osario":
                for x in range(1, 6):
                    for y in range(1, 6):
                        if hypot(x - 3, y - 3) < 2.6: P(x, y, canto)
                P(3, 3, C); P(4, 3, osc); P(3, 4, osc); P(2, 2, brillo)
            if id_ == "fragua":
                for x in range(1, 5):
                    for y in range(1, 5): P(x, y, a[1])
                P(1, 1, a[2]); P(2, 2, a[2]); P(3, 3, a[0]); P(2, 3, a[0]); P(3, 2, a[0])
    return c


# ---------------------------------------------------------------- muro de fondo de la partida, 48 × 32
def muro_fondo(id_):
    C, osc, *_ = BIOMAS[id_]["muro"]
    base, linea, luz = mezcla(C, osc, .38), mezcla(C, osc, .08), mezcla(C, osc, .62)
    c = Lienzo(48, 32, base)
    r = Random(id_ + "mf")
    if id_ in ("pradera", "refugio", "cisterna"):
        h = 8 if id_ != "cisterna" else 16
        for y in range(0, 32, h):
            c.caja(0, y, 48, 1, linea); c.caja(0, y + 1, 48, 1, luz if id_ == "cisterna" else base)
            for x in range((y // h % 2) * 8, 48, 16): c.caja(x, y, 1, h, linea); c.caja(x + 2, y + 2, r.randrange(3, 7), 1, luz)
        if id_ == "pradera":
            for x in range(3, 48, 11): c.caja(x, 8, 2, r.randrange(3, 7), mezcla(C, BIOMAS[id_]["acento"][0], .55))
    if id_ == "raigambre":
        for k in range(6):
            for y in range(32):
                x = k * 8 + 2 * sin(y * 2 * pi / 32 + k)
                c.punto(x % 48, y, linea); c.punto((x + 1) % 48, y, luz)
    if id_ == "osario":
        for y in range(0, 32, 16):
            for x in range(0, 48, 12):
                xx = x + (6 if y else 0)
                for t in range(26):
                    q = pi * t / 25; c.punto((xx + 6 - 5 * cos(q)) % 48, y + 13 - 10 * sin(q), luz); c.punto((xx + 6 - 5 * cos(q)) % 48, y + 14 - 10 * sin(q), linea)
    if id_ == "fragua":
        for x in range(0, 48, 24):
            for y in range(0, 32, 16):
                c.caja(x, y, 24, 1, linea); c.caja(x, y, 1, 16, linea); c.caja(x + 1, y + 1, 22, 1, luz)
                for a in (3, 20):
                    for b in (4, 12): c.punto(x + a, y + b, luz); c.punto(x + a + 1, y + b + 1, linea)
    return c


# ---------------------------------------------------------------- vistas, 200 × 120: fondo + frente
def vista(id_):
    W, H = 200, 120
    s, m, a = (BIOMAS[id_][k] for k in ("suelo", "muro", "acento"))
    r = Random(id_ + "vista")
    f, g = Lienzo(W, H), Lienzo(W, H)
    cielos = {"pradera": ["#0c1a1c", "#12282a", "#1c3f3c", "#33604e", "#6f8a5c"], "raigambre": ["#120c0e", "#241914", "#3d2b1c", "#5f4a28", "#8f7a3c"],
              "cisterna": ["#081018", "#0e2130", "#163a4c", "#245a68", "#3f8a8a"], "osario": ["#0c0b10", "#1a1820", "#2c2933", "#46404e", "#6d6272"],
              "fragua": ["#08090b", "#15171b", "#2b1a16", "#5a2614", "#a8481a"]}[id_]
    for y in range(H):
        for x in range(W):
            if id_ == "pradera": v = (y / 92) ** 1.6
            elif id_ == "fragua": v = max(0, 1.05 - hypot((x - 100) / 95, (y - 88) / 62))
            else: v = max(0, 1.0 - hypot((x - 100) / 92, (y - 46) / 66))
            f.punto(x, y, tono(cielos, v * .95, x, y, True))
    if id_ == "pradera":
        for _ in range(34): f.punto(r.randrange(W), r.randrange(50), r.choice(("#6f8f88", "#c9d3b8")))
        f.elipse(148, 30, 13, 13, "#d3c08c"); f.elipse(146, 28, 11, 11, "#efe2b4"); f.elipse(150, 33, 3, 2, "#d3c08c")
        for b, col, amp, q in ((72, "#1b3f3a", 9, 31), (82, "#16322b", 6, 19)):
            for x in range(W): f.caja(x, b - amp * sin(x / q) - 3 * sin(x / 7.3), 1, H, col)
        for x, y, w in ((30, 48, 9), (58, 62, 9), (118, 44, 9), (92, 70, 8)):
            f.caja(x, y, w, 60, m[2]); f.caja(x, y, 2, 60, m[3]); f.caja(x + w - 2, y, 2, 60, m[1]); f.caja(x - 2, y - 3, w + 4, 4, m[3]); f.caja(x - 2, y - 3, w + 4, 1, m[4])
            for yy in range(y + 6, H, 8): f.caja(x, yy, w, 1, m[1])
        f.caja(28, 40, 42, 5, m[2]); f.caja(28, 40, 42, 1, m[4])
        for x in range(W): f.caja(x, 96 + 2 * sin(x / 17), 1, 30, s[2])
    if id_ == "raigambre":
        for k in range(5):  # haces de luz
            x0 = 62 + k * 22
            for y in range(0, 96):
                if k % 2 == 0: [f.punto(x, y, cielos[3] if (x + y) % 2 else cielos[4]) for x in range(int(x0 - y * .3), int(x0 - y * .3 + 7))]
        for x, w in ((18, 15), (52, 9), (84, 7), (128, 10), (160, 17)):
            for y in range(H):
                ww = w + max(0, y - 74) ** 1.5 * .07 + max(0, 14 - y) * .5; xx = x + 3 * sin(y / 23 + x)
                f.caja(xx - ww / 2, y, ww, 1, m[1]); f.caja(xx + (ww / 2 - 2) * (-1 if x > 100 else 1), y, 2, 1, m[3])
                if (y + x) % 9 < 5: f.punto(xx + (y // 9 % 3) * 2 - 2, y, m[0])
        for x in range(W): f.caja(x, 98 + 3 * sin(x / 21), 1, 30, s[2])
        for x, y, w in ((40, 97, 11), (56, 100, 7), (142, 96, 13), (112, 101, 6)):
            f.caja(x + w // 2 - 1, y - 5, 3, 8, "#a08a5a"); f.elipse(x + w / 2, y - 6, w / 2, 3.4, a[1]); f.caja(x + 2, y - 9, w - 5, 1, a[2])
    if id_ == "cisterna":
        for k in range(5):
            x = 4 + k * 42
            for y in range(20, 84):
                for xx in range(x, x + 42):
                    dx = abs(xx - x - 21)
                    if dx > 14 or hypot(dx, max(0, 48 - y)) > 15 + (y > 48) * 9: f.punto(xx, y, m[1] if dx < 17 else m[2])
            f.caja(x - 3, 44, 7, 40, m[2]); f.caja(x - 3, 44, 2, 40, m[3]); f.caja(x - 5, 41, 11, 3, m[3]); f.caja(x - 5, 41, 11, 1, m[4]); f.caja(x + 3, 44, 1, 40, m[1])
        f.caja(0, 15, W, 6, m[2]); f.caja(0, 15, W, 1, m[4]); f.caja(0, 20, W, 1, m[1])
        for y in range(84, H):  # agua: reflejo ondulado
            for x in range(W):
                sx = int(x + 2 * sin(y / 1.7)); sy = 84 - (y - 84) * 2
                q = f.p[max(0, min(W - 1, sx)), max(0, sy)][:3]
                f.p[x, y] = tuple(int(q[i] * .55 + rgb(a[0])[i] * .35) for i in range(3)) + (255,)
        for _ in range(26): x, y = r.randrange(W), r.randrange(86, H); f.caja(x, y, r.randrange(3, 12), 1, a[1] if r.random() < .7 else a[2])
    if id_ == "osario":
        for k, R in enumerate((30, 38, 47, 57)):  # túnel de costillas
            col = (m[1], m[2], m[3], m[4])[k]
            for t in range(400):
                q = pi * (t / 399) * 1.24 - pi * .12
                for j in range(2 + k): f.punto(100 - (R + j) * 1.15 * cos(q), 78 - (R + j) * sin(q), col if j else mezcla(col, m[5], .4))
            f.caja(97 - k, 78 - R - 5 - k, 7 + 2 * k, 6 + k, col); f.caja(97 - k, 78 - R - 5 - k, 7 + 2 * k, 1, m[4])
        for x in range(W): f.caja(x, 94 + 2 * sin(x / 9) + 2 * sin(x / 23), 1, 40, s[2])
        for _ in range(26): x, y = r.randrange(W), r.randrange(97, 116); f.caja(x, y, r.randrange(2, 7), 1, m[2]); f.punto(x, y - 1, m[3])
        for x, y in ((72, 84), (131, 80), (100, 88)): f.elipse(x, y, 3, 4, a[1]); f.elipse(x, y + 1, 1.8, 2.4, a[2]); f.punto(x, y - 6, a[1])
    if id_ == "fragua":
        for x in (0, 34, 144, 178):
            f.caja(x, 0, 22, 100, m[1]); f.caja(x + (20 if x < 100 else 0), 0, 2, 100, "#8a4a22"); f.caja(x + (18 if x < 100 else 2), 0, 2, 100, m[2])
            for y in range(6, 100, 16): f.caja(x, y, 22, 2, m[0]); f.caja(x + 4, y + 6, 2, 2, m[3]); f.caja(x + 15, y + 6, 2, 2, m[3])
        for y in range(34, 100):  # horno con boca de serpiente
            w = 34 - max(0, 52 - y) * .8
            f.caja(100 - w, y, w * 2, 1, m[1]); f.punto(100 - w, y, m[3]); f.punto(100 + w - 1, y, "#8a4a22")
        for y in range(62, 100):
            w = 21 * (1 - max(0, (76 - y) / 15) ** 2) ** .5
            for x in range(int(100 - w), int(100 + w)): f.punto(x, y, tono(["#8a2a0e", "#cf5a1c", "#f09a34", "#ffcb62", "#ffedb0"], (y - 58) / 42 - abs(x - 100) / 60 + .1 * sin(x), x, y, True))
        for sx in (-1, 1):
            f.elipse(100 + sx * 17, 52, 5, 3, "#f09a34"); f.caja(99 + sx * 17, 50, 2, 4, "#1a0d08")
            for k in range(9): f.caja(100 + sx * 13 - (4 - k // 2) // 2, 63 + k, max(1, 4 - k // 2), 1, m[4])
        for x in range(W): f.caja(x, 99, 1, 30, s[1] if x % 20 else s[0])
        f.caja(0, 99, W, 1, "#8a4a22")
        for x in range(66, 134): f.caja(x, 100 + abs(x - 100) // 9, 1, 8, "#5a2a16" if x % 20 else s[0])
        for x, h in ((62, 40), (138, 52)):
            for y in range(0, h, 5): f.caja(x, y, 3, 4, m[3] if y // 5 % 2 else m[2]); f.punto(x + 1, y + 1, m[0])
            f.caja(x - 3, h, 9, 3, m[2]); f.caja(x + 4, h + 3, 2, 5, m[3])
    # Primer plano: silueta que enmarca los dos lados
    C = m[0]
    for x in range(W):
        lado = min(x, W - 1 - x)
        h = max(0, 30 - lado * .75) + 3 + 2 * sin(x / 5.0) + r.randrange(2)
        if id_ in ("pradera", "raigambre", "osario"): g.caja(x, H - h, 1, h + 1, C); g.punto(x, H - h, m[1])
    if id_ == "pradera":
        for _ in range(60):
            x = r.randrange(W); lado = min(x, W - 1 - x); b = H - max(0, 30 - lado * .75)
            for k in range(r.randrange(3, 8)): g.punto(x + k // 4, b - k, a[0] if k < 5 else a[1])
    if id_ == "raigambre":
        for y in range(H):
            for sx in (0, 1):
                w = 12 + 4 * sin(y / 17) + max(0, 20 - y) * .8
                g.caja(W - w if sx else 0, y, w, 1, C); g.punto(W - w if sx else w - 1, y, m[2])
    if id_ == "cisterna":
        for sx in (0, 1):
            g.caja(W - 16 if sx else 0, 0, 16, H, C); g.caja(W - 16 if sx else 14, 0, 2, H, m[1]); g.caja(W - 21 if sx else 0, 92, 21, 6, C); g.caja(W - 21 if sx else 0, 92, 21, 1, m[2])
    if id_ == "osario":
        for sx in (0, 1):
            for t in range(120):
                q = t / 119; x = 4 + 22 * sin(q * pi * .55); y = H - 6 - q * 100
                w = 7 - 5 * q
                g.caja(W - x - w if sx else x, y, w, 2, C); g.punto(W - x - w if sx else x + w, y, m[2])
    if id_ == "fragua":
        for sx in (0, 1):
            for y in range(H): w = 10 + (4 if (y // 6) % 5 == 0 else 0); g.caja(W - w if sx else 0, y, w, 1, C)
            g.elipse(W - 8 if sx else 8, 104, 18, 18, C); g.elipse(W - 8 if sx else 8, 104, 6, 6, m[1])
    return f, g


# ---------------------------------------------------------------- campamento
CIELO = ["#0a1418", "#0e1f24", "#143034", "#1e4644", "#38584a", "#6e5a3c", "#a8662f"]
CERCA = ["#0e1517", "#1f2a2d", "#334044", "#4c5c5e", "#73837f"]
LUZ = ["#7a3f1c", "#c4702c", "#e89a48"]


def sillar(c, x, y, w, h, luz, r, t=CERCA):
    c.caja(x, y, w, h, t[2])
    yy = y
    while yy < y + h:
        n = r.choice((6, 7, 8)); n = min(n, y + h - yy)
        c.caja(x, yy, w, 1, t[1])
        if w > 8: c.caja(x + r.randrange(3, w - 3), yy, 1, n, t[1])
        c.caja(x + r.randrange(1, max(2, w - 4)), yy + 2, 3, 1, t[3])
        yy += n
    lado = x + w - 1 if luz > 0 else x
    c.caja(lado, y, 1, h, LUZ[1]); c.caja(lado - luz, y, 1, h, LUZ[0])
    c.caja(x, y, w, 1, t[4])


def portal(ojos, e=1.0):
    """Cabeza de serpiente tallada: la entrada al descenso. 112 × 104 por `e`.

    Al ampliar crece la forma, no el píxel: los sillares y los rombos conservan su grano.
    """
    W, H, cx = round(112 * e), round(104 * e), 56 * e
    c = Lienzo(W, H)
    t = ["#0b1214", "#18262a", "#263a3e", "#38504f", "#567069", "#80968a"]
    ancho = [(0, 14), (8, 26), (18, 37), (32, 46), (46, 51), (70, 52), (104, 49)]
    g = 1 if e < 1.5 else 1.5  # grano de la talla

    def media(v):
        for (a, u), (b, w) in zip(ancho, ancho[1:]):
            if a <= v <= b: return (u + (w - u) * (v - a) / (b - a)) * e
        return ancho[-1][1] * e

    for dx, h in ((0, 22), (12, 20), (-12, 20), (23, 17), (-23, 17)):  # cresta
        b = (17 + abs(dx) * .42) * e
        for j in range(int(h * e)):
            w = max(1, (h * e - j) // 2.4); x = cx + dx * e + dx * j * .012
            c.caja(x - w, b - j, w, 1, t[4]); c.caja(x, b - j, w, 1, t[2])
    for y in range(int(12 * e), H):
        v0 = y / e - 12; m = media(v0)
        for x in range(int(cx - m), int(cx + m)):
            px, py = abs(x + .5 - cx), y - 12 * e
            v = .55 - v0 / 150 - (px / m) ** 3 * .28 + (.2 if v0 < 5 else 0)
            q = (px + py * 1.25) % (14 * g), (px - py * 1.25) % (14 * g)
            if v0 < 26 and px < 34 * e and min(q) < 1.2: v -= .2
            if v0 >= 26 and (y % 11 == 0 or int(x + (y // 11) * 7) % 17 == 0): v -= .15
            c.punto(x, y, tono(t, v, x, y))
    for s in (-1, 1):
        for y in range(int(20 * e), int(56 * e)):
            for x in range(W):
                d, u = (x + .5 - cx) * s / e, (y + .5) / e
                if not 11 < d < 43: continue
                techo = 38 - (d - 12) * .33 + max(0, d - 36)
                if techo - 3 <= u < techo + 2: c.punto(x, y, t[5] if u < techo - 3 + 1 / e else t[4])
                elif techo + 2 <= u < techo + 5: c.punto(x, y, t[1])
                r2 = ((d - 26.5) / 10.5) ** 2 + ((u - 43.5 + (d - 26) * .22) / 5.2) ** 2
                if r2 < 1.25 and u > techo + 2:
                    c.punto(x, y, t[0])
                    if r2 < .8: c.punto(x, y, ((LUZ[2] if r2 < .4 else LUZ[1]) if ojos else t[2]) if abs(d - 26) > 1.6 else t[0])
        c.caja(cx + s * 7 * e - 1.5 * e, 54 * e, 3 * e, 2 * e, t[0]); c.caja(cx + s * 7 * e - 1.5 * e, 53 * e, 3 * e, 1, t[4])
    for y in range(int(58 * e), H):  # boca: túnel
        w = 37 * e * max(0, 1 - max(0, (80 - y / e) / 22) ** 2) ** .5
        for x in range(int(cx - w), int(cx + w)):
            b = w - abs(x + .5 - cx)
            c.punto(x, y, t[4] if b < 1.5 or y == int(58 * e) else t[1] if b < 4 else tono(["#050809", "#0a1012", "#111b1c"], .6 if b < 12 else 0, x, y, True))
    for s in (-1, 1):  # colmillos
        for d, h, w0, y0 in ((23, 21, 6, 65), (11, 9, 4, 61)):
            for k in range(int(h * e)):
                w = max(1, round(w0 * e * (1 - k / (h * e)))); x = round(cx + s * d * e - w // 2); y = int(y0 * e) + k
                c.caja(x, y, w, 1, "#a9a486"); c.punto(x + (w - 1 if s < 0 else 0), y, "#d8cfa8"); c.punto(x + (0 if s < 0 else w - 1), y, "#6a6a58")
    for y in range(int(30 * e), H):  # borde encendido por los braseros
        m = media(y / e - 12)
        for x, dd in ((int(cx - m), 1), (int(cx + m) - 1, -1)): c.punto(x, y, LUZ[1] if y > 60 * e else LUZ[0]); c.punto(x + dd, y, LUZ[0] if y > 60 * e else t[3])
    return c


def fuego(f):
    """Brasero de piedra con fuego, 32 × 48; 6 fotogramas en bucle."""
    c = Lienzo(32, 48)
    ph = f * pi / 3
    br = M["brasa"]
    for y in range(2, 25):
        k = (24 - y) / 22  # 0 abajo, 1 arriba
        for x in range(32):
            eje = 15.5 + 3 * k * sin(ph + k * 4)
            w = 9.5 * (1 - k) ** .8 * (.72 + .28 * sin(k * 9 - ph * 2)) + .4
            d = abs(x - eje) / max(.5, w)
            lengua = abs(x - (15.5 + 7 * sin(ph * 2 + 1) * k - 5)) < 2.2 * (.62 - k) * 2.4
            if d < 1: c.punto(x, y, br[5] if d < .32 and k < .5 else br[4] if d < .58 and k < .72 else br[3] if d < .82 else br[2])
            elif lengua and k < .6: c.punto(x, y, br[2])
    for i in range(3):
        y = (20 - ((f + i * 2) % 6) * 4); c.punto(9 + i * 7 + (f + i) % 2, y, br[3 + (i == 1)])
    p = ["#0c1113", "#263236", "#3d4c50", "#647678", "#9fada6"]
    for y, w, col in ((23, 13, 4), (24, 14, 3), (25, 14, 3), (26, 13, 2), (27, 11, 2), (28, 9, 1), (29, 5, 1)):
        c.caja(16 - w, y, w * 2, 1, p[col]); c.caja(16 - w, y, 3, 1, p[min(4, col + 1)]); c.caja(16 + w - 4, y, 4, 1, p[max(1, col - 1)])
    c.caja(6, 22, 20, 1, br[1]); [c.caja(x, 22, 2, 1, br[3]) for x in range(7 + f % 2, 25, 5)]
    c.caja(12, 30, 8, 11, p[2]); c.caja(12, 30, 2, 11, p[3]); c.caja(18, 30, 2, 11, p[1]); c.caja(14, 34, 4, 2, p[1])
    for y, w, col in ((41, 7, 3), (42, 8, 2), (43, 9, 3), (44, 10, 2), (45, 10, 1)): c.caja(16 - w, y, w * 2, 1, p[col])
    return c


def campamento(nombre, W, H, suelo, gx, luna, columnas, e=1.0):
    r = Random(21)
    lejos, medio, cerca = Lienzo(W, H), Lienzo(W, H), Lienzo(W, H)
    for y in range(suelo + 2):
        for x in range(W): lejos.punto(x, y, tono(CIELO, (y / suelo) ** 1.9 * .98, x, y, True))
    for _ in range(W * suelo // 750):
        x, y = r.randrange(W), int(r.random() ** 1.5 * suelo * .62); lejos.punto(x, y, r.choice(("#6f8f88", "#c9d3b8", "#3f5c5a")))
        if r.random() < .08: [lejos.punto(x + a, y + b, "#6f8f88") for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]; lejos.punto(x, y, "#eef0d8")
    mx, my, mr = luna
    for y in range(my - mr - 5, my + mr + 6):
        for x in range(mx - mr - 5, mx + mr + 6):
            d = hypot(x - mx, y - my)
            if d <= mr: lejos.punto(x, y, tono(["#a08c63", "#d3c08c", "#efe2b4", "#f8f0cc"], 1 - hypot(x - mx + mr * .35, y - my + mr * .35) / mr * .62, x, y, True))
            elif d <= mr + 4 and (x + y) % 2: lejos.punto(x, y, "#2c5450")
    for a, b, q in ((-3, 2, 2.6), (4, -4, 1.8), (3, 5, 1.6)): lejos.elipse(mx + a, my + b, q, q * .8, "#c4b07e")
    for base, amp, per, col, niebla, fase in ((.80, .15, 47, "#1d3f40", "#2a5450", 1.0), (.90, .09, 29, "#16302f", "#1f423e", 4.0)):
        for x in range(W):
            h = sin(x / per + fase) * .6 + sin(x / (per * .41) + fase * 2) * .4 + sin(x / 5.3) * .09
            t = int(suelo * (base - amp * h * .7)); lejos.caja(x, t, 1, suelo - t + 2, col); lejos.punto(x, t, niebla)
            for y in range(suelo - 14, suelo + 1): (x * 3 + y * 5) % 7 < (y - suelo + 14) / 4 and lejos.punto(x, y, niebla)
    x = 0
    while x < W:  # pinar en silueta
        h = r.randrange(10, 26)
        for k in range(h): w = (k % 6) * .5 + k * .16; lejos.caja(x - w, suelo - h + k, w * 2 + 1, 1, "#10211f")
        x += r.randrange(5, 12)
    # Suelo de losas en perspectiva: calor entre los braseros
    losas = ["#0d1416", "#162022", "#22302f", "#34403a", "#54492f", "#7a5a30"]
    for y in range(suelo, H):
        pr = (y - suelo) / (H - suelo)
        fila = int(pr ** .6 * 7); borde = int(((y + 1 - suelo) / (H - suelo)) ** .6 * 7) != fila
        for x in range(W):
            lat = (x - gx) / (.35 + pr)
            junta = int(lat + (fila % 2) * 22) % 44
            v = .82 - hypot((x - gx) / 105, (y - suelo - 26) / 70) * .62
            col = tono(losas, v, x, y, True)
            if borde or junta < 1.6 / (.4 + pr): col = mezcla(col, "#070b0c", .6)
            elif junta < 3 / (.4 + pr) or int(((y - 1 - suelo) / (H - suelo) if y > suelo else 0) ** .6 * 7) != fila: col = mezcla(col, "#8a9a86", .13)
            medio.punto(x, y, col)
    # Escalones de la entrada y portal
    for k in range(3): medio.caja(gx - 44 * e - k * 6, suelo + k * 3, 88 * e + k * 12, 3, CERCA[2 - k // 2]); medio.caja(gx - 44 * e - k * 6, suelo + k * 3, 88 * e + k * 12, 1, CERCA[4] if k == 0 else CERCA[3])
    p = portal(False, e); arriba = suelo - p.h + 1
    medio.pegar(p.im.crop((0, max(0, -arriba), min(p.w, W - (gx - p.w // 2)), p.h)), gx - p.w // 2, max(0, arriba))
    for dx in (-1, 1) if e == 1 else ():  # arcos que flanquean
        for k in (0, 1):
            x = gx + dx * (68 + k * 40) - 5
            if not -8 < x < W: continue
            top = suelo - (84 if (k + (dx > 0)) % 2 == 0 else 52)
            sillar(medio, x, top, 10, suelo - top, -dx, r, ["#0c1719", "#172729", "#22383a", "#304a49", "#456059"])
            if k == 0 and top < suelo - 70: medio.caja(min(x, gx + dx * 50), top - 5, abs(gx + dx * 50 - x) + 6, 6, "#22383a"); medio.caja(min(x, gx + dx * 50), top - 5, abs(gx + dx * 50 - x) + 6, 1, "#456059")
    for x, y, w, capitel in columnas:
        luz = 1 if x + w / 2 < gx else -1
        sillar(cerca, x, y, w, suelo + 7 - y, luz, r)
        sillar(cerca, x - 3, suelo + 3, w + 6, 9, luz, r)
        if capitel: sillar(cerca, x - 3, y - 7, w + 6, 7, luz, r)
        else:
            for k in range(w):
                for yy in range(y, y + (k if luz > 0 else w - k) // 3 + r.randrange(2)): cerca.punto(x + k, yy, "#000000", 0)
        for _ in range(4):  # hiedra colgante
            hx, hy = x + r.randrange(w), y - (7 if capitel else -3)
            for k in range(r.randrange(14, 44)):
                hx += r.choice((-1, 0, 0, 0, 1)); cerca.punto(hx, hy + k, "#24513a"); k % 3 == 0 and cerca.caja(hx, hy + k, 2, 2, r.choice(("#2f6b45", "#3f8553", "#24513a")))
    for _ in range(20):
        x, y = r.randrange(W), r.randrange(suelo + 6, H)
        if abs(x - gx) < 46 and y < suelo + 40: continue
        for dx, h in ((0, 3), (1, 5), (2, 6), (3, 4), (4, 3)): [cerca.punto(x + dx, y - k, "#1f4a34" if k < h - 1 else "#4c8a55") for k in range(h)]
    return lejos, medio, cerca


# Recuerdos del viaje: se añaden según el nivel máximo alcanzado
def recuerdo(n):
    r = Random(n)
    if n == "enredadera":
        c = Lienzo(22, 64)
        for k0 in (4, 11, 16):
            x = k0
            for y in range(r.randrange(40, 64)):
                x += r.choice((-1, 0, 0, 0, 1)); c.punto(x, y, "#2f6b45")
                if y % 4 == 0: c.caja(x - 1, y, 3, 2, r.choice(("#3a7a4d", "#4c9a5c"))); c.punto(x, y, "#79b563")
                if y % 11 == 6: c.caja(x - 1, y, 3, 1, "#e8dcae"); c.caja(x, y - 1, 1, 3, "#e8dcae"); c.punto(x, y, "#f0b541")
    if n == "setas":
        c = Lienzo(28, 26)
        for x, h, w in ((8, 17, 13), (19, 11, 10), (13, 6, 7)):
            c.caja(x - 1, 25 - h, 3, h, "#c8b284"); c.caja(x + 1, 25 - h, 1, h, "#8a734c")
            for k in range(w // 2): c.caja(x + .5 - w / 2 + max(0, 3 - k) * 1.0, 25 - h - w // 2 + k + 2, w - max(0, 3 - k) * 2, 1, ("#d7d66e", "#b3b45a", "#8d9743", "#6f7d35", "#4b5628", "#4b5628")[k])
            c.caja(x - 2, 25 - h - w // 2 + 4, 2, 1, "#f2f0b8")
        c.contorno("#14100b")
    if n == "fuente":
        c = Lienzo(30, 34)
        for y in range(18, 32):
            w = 14 - max(0, y - 25) * .9; c.caja(15 - w, y, w * 2, 1, "#5b7f94" if y < 25 else "#38546a"); c.caja(15 - w, y, 3, 1, "#93b4bd")
        c.caja(1, 17, 28, 2, "#c9dbd3"); c.caja(3, 19, 24, 2, "#2f8286"); c.caja(6, 19, 8, 1, "#6bb8ae"); c.caja(18, 20, 6, 1, "#6bb8ae")
        c.caja(13, 5, 4, 13, "#6bb8ae"); c.caja(14, 5, 1, 13, "#d9f4ea")
        c.elipse(15, 5, 6, 4.5, "#5b7f94"); c.elipse(14, 4, 4, 2.6, "#93b4bd"); c.caja(11, 4, 2, 2, "#0a1218"); c.caja(17, 4, 2, 2, "#0a1218")
        c.contorno("#0a1218")
    if n == "craneo":
        c = Lienzo(32, 28)
        for y in range(2, 24):
            w = 13 - abs(y - 9) * .55 if y < 16 else 9 - (y - 16) * .35
            c.caja(16 - w, y, w * 2, 1, "#b5a88b" if y < 13 else "#857a67"); c.caja(16 - w, y, 3, 1, "#dccfad"); c.caja(16 + w - 3, y, 3, 1, "#5a5147")
        c.caja(9, 2, 12, 2, "#dccfad")
        for x in (6, 19): c.elipse(x + 3.5, 11, 3.6, 3.2, "#14110f"); c.caja(x + 3, 10, 2, 2, "#a893a6")
        c.caja(14, 17, 1, 2, "#14110f"); c.caja(17, 17, 1, 2, "#14110f")
        for x in (9, 13, 17, 21): c.caja(x, 23, 2, 4 if x in (9, 21) else 2, "#dccfad")
        c.contorno("#14110f")
    if n == "estandarte":
        c = Lienzo(20, 54)
        c.caja(0, 1, 20, 3, "#8f6d2f"); c.caja(0, 1, 20, 1, "#f0b541")
        for y in range(4, 50):
            x0, w = 2, 16
            for x in range(x0, x0 + w):
                if y > 42 and abs(x - 9.5) < (y - 42) * 1.0: continue
                c.punto(x, y, "#14432f" if x > 13 else "#1f6a44" if (x + y // 7) % 7 else "#2a8455")
            c.punto(2, y, "#f0b541"); c.punto(17, y, "#a3661c")
        for k in range(8):
            for y0 in (12, 28): c.caja(10 - (4 - abs(k - 4)) , y0 + k * 1, max(1, (4 - abs(k - 4)) * 2), 1, "#f0b541" if k < 4 else "#c9882e")
        c.contorno("#0a1c14")
    return c


if __name__ == "__main__":
    for i in BIOMAS:
        if i != "refugio":
            marco(i).im.save(SAL / f"marco-{i}.png", optimize=True)
            f, g = vista(i); f.im.save(SAL / f"vista-{i}-fondo.png", optimize=True); g.im.save(SAL / f"vista-{i}-frente.png", optimize=True)
        muro_fondo(i).im.save(SAL / f"muro-{i}.png", optimize=True)
    FORMAS = {"alto": (200, 400, 222, 100, (171, 141, 12), [(-3, 96, 20, True), (184, 122, 19, False)]),
              "ancho": (480, 270, 186, 368, (220, 36, 15), [(8, 66, 22, True), (212, 118, 17, False), (466, 52, 24, True)], 2.4)}
    for n, d in FORMAS.items():
        for k, l in zip(("lejos", "medio", "cerca"), campamento(n, *d)): l.im.save(SAL / f"campamento-{n}-{k}.png", optimize=True)
    OJOS = {}
    # Ojos del portal: capa aparte que se enciende
    for n, e in (("alto", 1.0), ("ancho", 2.4)):
        a, b = portal(False, e), portal(True, e)
        o = Lienzo(a.w, a.h)
        for y in range(a.h):
            for x in range(a.w):
                if a.p[x, y] != b.p[x, y]: o.p[x, y] = b.p[x, y]
        x0, y0, x1, y1 = o.im.getbbox()
        OJOS[n] = [[x0 + FORMAS[n][3] - a.w // 2, y0 + FORMAS[n][2] - a.h + 1], x1 - x0]
        o.im.crop((x0, y0, x1, y1)).save(SAL / f"portal-ojos-{n}.png", optimize=True)
    t = Lienzo(192, 48)
    for f in range(6): t.pegar(fuego(f), f * 32, 0)
    t.im.save(SAL / "brasero.png", optimize=True)
    for n in ("enredadera", "setas", "fuente", "craneo", "estandarte"): recuerdo(n).im.save(SAL / f"recuerdo-{n}.png", optimize=True)
    pos = {"alto": {"tamano": [200, 400], "ojos": OJOS["alto"][0], "ancho_ojos": OJOS["alto"][1], "braseros": [[28, 250], [172, 250]],
                    "recuerdos": {"enredadera": [[0, 88]], "setas": [[42, 206]], "fuente": [[134, 199]], "craneo": [[166, 97]], "estandarte": [[34, 146], [146, 146]]}},
           "ancho": {"tamano": [480, 270], "ojos": OJOS["ancho"][0], "ancho_ojos": OJOS["ancho"][1], "braseros": [[232, 234], [466, 234]],
                     "recuerdos": {"enredadera": [[8, 58]], "setas": [[196, 200]], "fuente": [[22, 192]], "craneo": [[205, 94]], "estandarte": [[236, 92], [450, 92]]}}}
    meta = {"nota": "Posiciones en píxeles del dibujo; esquina superior izquierda. Braseros: centro del pie.",
            "brasero": {"ancho": 32, "alto": 48, "fotogramas": 6, "ms": 110, "ancla": [16, 46]},
            "aparece_al": {"enredadera": "alcanzar el nivel 3", "setas": "alcanzar el nivel 6", "fuente": "alcanzar el nivel 8", "craneo": "alcanzar el nivel 10", "estandarte y ojos": "ganar una partida"}, **pos}
    (SAL / "campamento.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False))
