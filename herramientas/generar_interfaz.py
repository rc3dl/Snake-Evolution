"""Dibuja el material de la interfaz: marcos, texturas, rótulo y escenario del campamento.

Todo es pixel art propio, creado aquí con código. Resultado: src/assets/interfaz/*.png
Uso:  python herramientas/generar_interfaz.py     (necesita Pillow)

Tres materiales con una función fija (ver docs/diseno/SISTEMA-VISUAL.md):
  piedra    = lugares y menús      madera/brasa = acciones      pergamino = lo que se lee y se elige
Los marcos son de 24 × 24 con esquinas de 8 (border-image): los bordes son lisos a lo
largo para poder estirarse sin deformar los píxeles; el dibujo está en las esquinas.
"""
from math import hypot, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

SALIDA = Path(__file__).resolve().parent.parent / "src" / "assets" / "interfaz"

PIEDRA = ["#0c1113", "#1c2427", "#2a3538", "#3d4a4d", "#5b6b6c", "#8a9a95"]
MADERA = ["#1a0e08", "#3b2114", "#5b3520", "#7f4d2b", "#ab763f", "#d6a262"]
BRASA = ["#3a1208", "#8a3512", "#cf6a1c", "#f09a34", "#ffcb62", "#ffedb0"]
PERGAMINO = ["#3a281a", "#8d6f45", "#c2a36d", "#dfc793", "#eedcb0", "#faf0d2"]
ORO, ORO_OSCURO = "#f0b541", "#a3661c"
AGUA, AGUA_OSCURA = "#4f97a3", "#24505c"
HIERRO, HIERRO_OSCURO = "#75878a", "#38474a"
SANGRE, SANGRE_OSCURA = "#c23f2a", "#5c1710"


def lienzo(ancho, alto):
    return Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))


def rgb(color):
    return tuple(int(color[i : i + 2], 16) for i in (1, 3, 5))


def mezcla(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(rgb(a) if isinstance(a, str) else a, rgb(b) if isinstance(b, str) else b))


def guardar(imagen, nombre, colores=None):
    SALIDA.mkdir(parents=True, exist_ok=True)
    if colores:
        imagen = imagen.convert("RGB").quantize(colores, dither=Image.Dither.NONE)
    imagen.save(SALIDA / f"{nombre}.png", optimize=True)


# ---------------------------------------------------------------- marcos
def marco(lineas, corte, fondo=None, lado=24):
    """Anillos de fuera a dentro. Cada línea es (arriba, izquierda, derecha, abajo).

    `corte` son los píxeles que se comen en cada esquina, en escalera.
    """
    im = lienzo(lado, lado)
    p = im.load()
    for y in range(lado):
        for x in range(lado):
            dx, dy = min(x, lado - 1 - x), min(y, lado - 1 - y)
            if dx + dy < corte:
                continue
            # Distancia al borde contando el chaflán de la esquina.
            d = min(dx, dy, dx + dy - corte)
            if d < len(lineas):
                arriba, izquierda, derecha, abajo = lineas[d]
                if dy <= dx:
                    c = arriba if y < lado / 2 else abajo
                else:
                    c = izquierda if x < lado / 2 else derecha
                p[x, y] = rgb(c) + (255,)
            elif fondo:
                p[x, y] = rgb(fondo) + (255,)
    return im


def esquinas(im, dibujo, colores):
    """Repite un dibujo pequeño, reflejado, en las cuatro esquinas."""
    p = im.load()
    n = im.width - 1
    for y, fila in enumerate(dibujo):
        for x, letra in enumerate(fila):
            if letra == " ":
                continue
            c = (0, 0, 0, 0) if letra == "." else rgb(colores[letra]) + (255,)
            for px, py in ((x, y), (n - x, y), (x, n - y), (n - x, n - y)):
                p[px, py] = c
    return im


def igual(c):
    return (c, c, c, c)


def marcos():
    s, m, b, g = PIEDRA, MADERA, BRASA, PERGAMINO
    # Losa: canto claro arriba, sombra abajo y una ranura tallada por dentro.
    losa = marco([igual(s[0]), (s[5], s[4], s[2], s[1]), (s[4], s[3], s[2], s[2]), igual(s[3]), igual(s[1]), (s[0], s[0], s[3], s[3])], 3)
    esquinas(losa, ["", "", "", "    kk", "    kh", ""], {"k": s[1], "h": s[5]})
    guardar(losa, "marco-piedra")

    # Tablón con clavos. El mismo dibujo para la acción normal y, en brasa, la principal.
    tabla = marco([igual(m[0]), (m[5], m[4], m[3], m[1]), (m[4], m[3], m[2], m[1]), (m[2], m[3], m[3], m[2])], 2, m[2])
    esquinas(tabla, ["", "", "", "   ks", "   kk"], {"k": m[0], "s": s[5]})
    guardar(tabla, "marco-madera")
    ascua = marco([igual(b[0]), (b[5], b[4], b[3], b[1]), (b[4], b[3], b[2], b[1]), (b[3], b[3], b[3], b[2])], 2, "#e08428")
    esquinas(ascua, ["", "", "", "   kk", "   kh"], {"k": b[1], "h": b[5]})
    guardar(ascua, "marco-brasa")
    # Tabla pequeña (compras, pestañas): canto fino.
    guardar(marco([igual(m[0]), (m[5], m[4], m[2], m[1])], 1), "marco-tablilla")
    guardar(marco([igual(b[0]), (b[5], b[4], b[2], b[1])], 1), "marco-tablilla-brasa")

    # Hueco tallado: sombra arriba y luz abajo, al revés que la losa.
    guardar(marco([(s[0], s[0], s[3], s[4]), (s[0], s[0], s[1], s[1])], 1), "marco-hueco")
    guardar(marco([(b[1], b[2], b[3], b[4]), (s[0], s[0], s[1], s[1])], 1), "marco-hueco-vivo")

    # Pergamino liso (hojas, resultados) y una esquina distinta por familia de carta.
    papel = [igual(g[0]), (g[5], g[4], g[2], g[1]), igual(g[3])]
    guardar(marco(papel, 2), "marco-pergamino")
    familias = {
        # Valor: cantoneras de oro.
        "valor": (["kkkkkkkk", "kooooook", "koohhok ", "kohook  ", "kohok   ", "koook   ", "kook    ", "kkk     "], {"k": g[0], "o": ORO, "h": BRASA[5]}, 0),
        # Movilidad: papel cortado en diagonal y cosido con hilo azul.
        "movilidad": ([".......k", "......kw", ".....kwo", "....kwo ", "...kwo  ", "..kwo   ", ".kwo    ", "kwo     "], {"k": AGUA_OSCURA, "w": AGUA, "o": g[5]}, 0),
        # Defensa: placas de hierro con remache.
        "defensa": (["kkkkkkkk", "kiiiiiik", "kiiiiidk", "kiihkidk", "kiikkidk", "kiiiiidk", "kidddddk", "kkkkkkkk"], {"k": PIEDRA[0], "i": HIERRO, "h": PIEDRA[5], "d": HIERRO_OSCURO}, 0),
        # Economía: una moneda en cada esquina.
        "economia": ([". kkkk  ", " kyyyyk ", "kyohhoyk", "kyhoooyk", "kyhoooyk", "kyoooodk", " kyyddk ", "  kkkk  "], {"k": g[0], "y": ORO, "o": BRASA[4], "h": BRASA[5], "d": ORO_OSCURO}, 2),
        # Maldita: papel quemado.
        "maldita": (["....k.kk", "...kk kr", "..krrkr ", ".kkr    ", "kkr     ", ".kr     ", "kk      ", "kr      "], {"k": "#160806", "r": SANGRE}, 3),
    }
    oscuro = ["#160806", "#3b1a14", "#4d231a", "#5a2a1f"]
    for nombre, (dibujo, colores, corte) in familias.items():
        base = [igual(oscuro[0]), (oscuro[3], oscuro[3], oscuro[1], oscuro[1]), igual(oscuro[2])] if nombre == "maldita" else papel
        papel_fondo = "#3a1c16" if nombre == "maldita" else "#e9d6a8"
        guardar(esquinas(marco(base, corte, papel_fondo), dibujo, colores), f"carta-{nombre}")


# ---------------------------------------------------------------- texturas que se repiten
def texturas():
    # Muro: sillares irregulares, con poco contraste para que el texto mande.
    r = Random(7)
    ancho, alto = 48, 32
    im = Image.new("RGB", (ancho, alto), rgb("#232d30"))
    p = im.load()
    for fila in range(4):
        y0 = fila * 8
        x = r.randrange(4, 12)
        inicio = x
        while x < inicio + ancho:
            largo = min(r.choice([10, 12, 14, 16]), inicio + ancho - x)
            if inicio + ancho - x - largo < 8:
                largo = inicio + ancho - x
            tono = r.choice(["#232d30", "#253033", "#212a2d", "#273235"])
            for yy in range(8):
                for xx in range(largo):
                    c = "#1b2326" if yy == 7 or xx == largo - 1 else "#2b373a" if yy == 0 else tono
                    p[(x + xx) % ancho, y0 + yy] = rgb(c)
            x += largo
    for _ in range(26):
        p[r.randrange(ancho), r.randrange(alto)] = rgb("#1f282b")
    guardar(im, "textura-muro", 8)

    # Veta de la madera y del pergamino.
    for nombre, tonos, n in (
        ("textura-madera", ["#5b3520", "#54301d", "#633b24"], 13),
        ("textura-brasa", ["#e08428", "#da7b24", "#e78d2e"], 13),
    ):
        im = Image.new("RGB", (48, 16), rgb(tonos[0]))
        d = ImageDraw.Draw(im)
        for i in range(n):
            y, x, largo = r.randrange(16), r.randrange(48), r.randrange(8, 26)
            for k in range(largo):
                d.point(((x + k) % 48, y), rgb(tonos[1 + i % 2]))
        guardar(im, nombre, 4)
    im = Image.new("RGB", (48, 48), rgb("#e9d6a8"))
    p = im.load()
    for _ in range(90):
        x, y = r.randrange(48), r.randrange(48)
        c = rgb(r.choice(["#e3ce9d", "#eeddb3", "#e0ca97"]))
        for k in range(r.randrange(1, 4)):
            p[(x + k) % 48, y] = c
    guardar(im, "textura-pergamino", 5)


# ---------------------------------------------------------------- rótulo
def rotulo():
    """SNAKE escrito con el cuerpo de la serpiente: escamas, rombos de oro y la cabeza en la S."""
    letras = {
        "S": [[(17, 5), (13, 2), (6, 2), (2, 6), (3, 10), (8, 12), (13, 14), (15, 18), (11, 22), (5, 22), (1, 20)]],
        "N": [[(2, 23), (2, 2), (4, 3), (14, 21), (16, 22), (16, 1)]],
        "A": [[(1, 23), (8, 2), (10, 2), (17, 23)], [(5, 15), (13, 15)]],
        "K": [[(2, 23), (2, 1)], [(15, 1), (4, 12), (16, 23)]],
        "E": [[(15, 2), (2, 2), (2, 22), (15, 22)], [(2, 12), (12, 12)]],
    }
    ancho, alto = 126, 34
    grosor = 2.7
    cuerpo = {}
    x0 = 5
    for letra in "SNAKE":
        for trazo in letras[letra]:
            recorrido = 0.0
            for (ax, ay), (bx, by) in zip(trazo, trazo[1:]):
                largo = hypot(bx - ax, by - ay)
                for k in range(int(largo * 4) + 1):
                    t = k / max(1, int(largo * 4))
                    cx, cy = x0 + ax + (bx - ax) * t, 5 + ay + (by - ay) * t
                    for y in range(int(cy) - 4, int(cy) + 5):
                        for x in range(int(cx) - 4, int(cx) + 5):
                            d = hypot(x - cx, y - cy)
                            if d <= grosor and d < cuerpo.get((x, y), (99,))[0]:
                                cuerpo[(x, y)] = (d, recorrido + largo * t)
                recorrido += largo
        x0 += 22 if letra != "S" else 24
    im = lienzo(ancho, alto)
    p = im.load()

    def pon(x, y, c):
        if 0 <= x < ancho and 0 <= y < alto:
            p[x, y] = rgb(c) + (255,)

    for x, y in cuerpo:  # contorno y sombra dura
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1, 2, 3):
                if (x + dx, y + dy) not in cuerpo:
                    pon(x + dx, y + dy, "#06130f" if dy < 2 else "#0b2a22")
    for (x, y), (d, s) in cuerpo.items():
        c = "#2fae62"
        if (x, y - 1) not in cuerpo or (x - 1, y - 1) not in cuerpo:
            c = "#8ff08a"
        elif (x, y + 1) not in cuerpo:
            c = "#0f6b50"
        fase = s % 7.5
        if abs(fase - 3.7) + d * 1.1 < 2.3:  # rombo de oro cada pocas escamas
            c = "#ffc64d" if fase < 3.7 else "#e08d23"
        pon(x, y, c)
    # Cabeza al final de la S, mirando a la N.
    cabeza = [
        "  kkkkkk   ",
        " kLLLLLLkk ",
        "kLGGyyGGGLk",
        "kGGGykGGGGk",
        "kGGGGGGGGgk",
        " kggggggwk ",
        "  kkkkkrrk ",
        "        rr ",
    ]
    colores = {"k": "#06130f", "L": "#8ff08a", "G": "#2fae62", "g": "#0f6b50", "y": "#ffd75e", "w": "#fff6da", "r": "#e4513a"}
    for y, fila in enumerate(cabeza):
        for x, letra in enumerate(fila):
            if letra != " ":
                pon(17 + x, 4 + y, colores[letra])
    guardar(im, "rotulo")


# ---------------------------------------------------------------- escenario del campamento
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def tramado(x, y, valor, tonos):
    """Elige entre dos tonos vecinos con una trama ordenada: degradado sin salirse de la paleta."""
    v = max(0.0, min(len(tonos) - 1.001, valor))
    i = int(v)
    return tonos[i + (1 if (v - i) * 16 > BAYER[y % 4][x % 4] + 0.5 else 0)]


def escenario(nombre, ancho, alto, suelo, luna, columnas, arco):
    r = Random(21)
    im = Image.new("RGB", (ancho, alto))
    p = im.load()
    cielo = [rgb(c) for c in ("#0a1216", "#0e1b20", "#13272c", "#1b373b", "#2c4644", "#5a4a38", "#93592d")]
    for y in range(suelo):
        for x in range(ancho):
            p[x, y] = tramado(x, y, (y / suelo) ** 1.7 * 6.2, cielo)
    for _ in range(ancho * suelo // 900):
        x, y = r.randrange(ancho), int(r.random() ** 1.6 * suelo * 0.6)
        p[x, y] = rgb(r.choice(["#6f8f88", "#c9d3b8", "#3f5c5a"]))
    # Luna partida por una nube.
    mx, my, mr = luna
    for y in range(my - mr - 3, my + mr + 4):
        for x in range(mx - mr - 3, mx + mr + 4):
            if not (0 <= x < ancho and 0 <= y < suelo):
                continue
            d = hypot(x - mx, y - my)
            if d <= mr:
                p[x, y] = tramado(x, y, 2.4 - hypot(x - mx + mr * 0.35, y - my + mr * 0.35) / mr * 1.5, [rgb(c) for c in ("#a08c63", "#d3c08c", "#efe2b4")])
            elif d <= mr + 2.5 and (x + y) % 2:
                p[x, y] = rgb("#24403f")

    # Montañas lejanas: dos perfiles.
    for base, amplitud, periodo, color, fase in ((0.80, 0.13, 47, "#152a2e", 1.0), (0.90, 0.09, 29, "#101f22", 4.0)):
        for x in range(ancho):
            h = sin(x / periodo + fase) * 0.6 + sin(x / (periodo * 0.41) + fase * 2) * 0.4 + sin(x / 5.3) * 0.08
            for y in range(int(suelo * (base - amplitud * h * 0.7)), suelo):
                p[x, y] = rgb(color)

    d = ImageDraw.Draw(im)
    s = PIEDRA

    def bloque(x, y, w, h, luz, tonos):
        """Columna o dintel de sillares. `luz` = lado que mira al fuego (-1 izquierda, 1 derecha)."""
        oscuro, medio, claro, vivo = tonos
        d.rectangle([x, y, x + w - 1, y + h - 1], fill=rgb(medio))
        yy = y
        while yy < y + h:
            alto_sillar = r.choice([6, 7, 8])
            d.line([x, yy, x + w - 1, yy], fill=rgb(oscuro))
            if w > 8:
                corte = x + r.randrange(3, w - 3)
                d.line([corte, yy, corte, min(y + h - 1, yy + alto_sillar)], fill=rgb(oscuro))
            for _ in range(w // 3):
                px, py = x + r.randrange(w), yy + r.randrange(1, alto_sillar)
                if py < y + h:
                    p[px, py] = rgb(r.choice([oscuro, claro]))
            yy += alto_sillar
        lado = x if luz < 0 else x + w - 1
        d.line([lado, y, lado, y + h - 1], fill=rgb(vivo))
        d.line([lado - luz, y, lado - luz, y + h - 1], fill=rgb(claro))
        d.line([x, y, x + w - 1, y], fill=rgb(claro))

    lejos = ("#0f1a1d", "#17262a", "#1f3236", "#3a3a30")
    cerca = ("#11191b", "#222d30", "#37454a", "#a5652f")

    # Arcada del fondo: pilares unidos por arcos, uno derruido.
    ax, ancho_arco, n, roto = arco
    techo = int(suelo * 0.42)
    for i in range(n + 1):
        x = ax + i * ancho_arco
        rota = i in roto
        y = techo + (int(suelo * 0.22) if rota else 0)
        bloque(x, y, 9, suelo - y, 1 if x < ancho / 2 else -1, lejos)
        if i < n and i not in roto and i + 1 not in roto:
            for xx in range(x + 9, x + ancho_arco):
                t = (xx - x - 9) / (ancho_arco - 9) * 2 - 1
                fondo_arco = techo + 6 + int((1 - (max(0.0, 1 - t * t)) ** 0.5) * 16)
                d.line([xx, techo - 5, xx, fondo_arco], fill=rgb(lejos[1]))
                p[xx, fondo_arco] = rgb(lejos[3])
            d.line([x, techo - 6, x + ancho_arco + 8, techo - 6], fill=rgb(lejos[2]))
            for k in range(x, x + ancho_arco + 8, 7):
                d.line([k, techo - 5, k, techo - 1], fill=rgb(lejos[0]))

    # Suelo de losas en perspectiva, más cálido cerca del centro (allí está el fuego).
    losas = [rgb(c) for c in ("#0d1315", "#141d1f", "#1d282a", "#2b3636", "#453d31")]
    for y in range(suelo, alto):
        prof = (y - suelo) / max(1, alto - suelo)
        for x in range(ancho):
            lateral = (x - ancho / 2) / (0.35 + prof)
            fila = int((prof ** 0.6) * 7)
            junta = int(lateral + (fila % 2) * 22) % 44
            luz = 3.4 - hypot((x - ancho / 2) / (ancho * 0.28), (prof - 0.25) * 2.0) * 1.7
            c = tramado(x, y, luz, losas)
            borde_fila = int((((y + 1 - suelo) / max(1, alto - suelo)) ** 0.6) * 7) != fila
            if borde_fila or junta < 1.6 / (0.4 + prof):
                c = mezcla(c, "#070b0c", 0.55)
            p[x, y] = c
    d.line([0, suelo, ancho, suelo], fill=rgb("#2b3636"))

    # Columnas cercanas, rotas a distinta altura, con capitel o escombro.
    for x, y, w, capitel in columnas:
        luz = 1 if x + w / 2 < ancho / 2 else -1
        pie = suelo + 7
        bloque(x, y, w, pie - y, luz, cerca)
        bloque(x - 3, pie - 5, w + 6, 8, luz, cerca)
        if capitel:
            bloque(x - 3, y - 6, w + 6, 6, luz, cerca)
        else:
            for k in range(w):  # rotura en diagonal
                for yy in range(y, y + (k * 5 // w if luz > 0 else (w - k) * 5 // w) + r.randrange(2)):
                    if yy < suelo:
                        p[x + k, yy] = p[max(0, x - 2) if luz > 0 else min(ancho - 1, x + w + 1), yy]
            for _ in range(3):
                bx = x + luz * r.randrange(8, 22) + (w if luz > 0 else 0)
                bloque(max(0, min(ancho - 8, bx)), pie - r.randrange(1, 4), 7, 5, luz, cerca)

    # Hiedra y matas: el sitio lleva mucho abandonado.
    for x, y, w, _ in columnas:
        for _ in range(3):
            hx, hy = x + r.randrange(w), y + r.randrange(2, 8)
            for k in range(r.randrange(10, 30)):
                if hy + k < suelo:
                    p[max(0, min(ancho - 1, hx + r.choice([0, 0, 1]))), hy + k] = rgb(r.choice(["#24513a", "#2f6b45", "#183a2b"]))
    for _ in range(ancho // 14):
        x = r.randrange(ancho)
        y = r.randrange(suelo + 2, alto)
        for dx, h in ((0, 3), (1, 5), (2, 4), (4, 3)):
            for k in range(h):
                if 0 <= x + dx < ancho and 0 <= y - k < alto:
                    p[x + dx, y - k] = rgb("#1d4330" if k < h - 1 else "#3a7a4d")
    guardar(im, nombre, 48)


def repisa():
    """Tablón de 48 × 18 donde se apoyan los objetos de la navegación. Se repite a lo ancho."""
    r = Random(3)
    im = lienzo(48, 18)
    p = im.load()
    filas = [MADERA[0], MADERA[5], MADERA[4], MADERA[3], MADERA[0]] + [MADERA[2]] * 10 + [MADERA[1], MADERA[1], MADERA[0]]
    for y, c in enumerate(filas):
        for x in range(48):
            p[x, y] = rgb(c) + (255,)
    for _ in range(9):  # vetas del canto
        x, y, w = r.randrange(48), r.randrange(6, 14), r.randrange(5, 14)
        for k in range(w):
            p[(x + k) % 48, y] = rgb(r.choice([MADERA[1], MADERA[3]])) + (255,)
    guardar(im, "repisa")


def plataforma():
    """Losa redonda de 76 × 26 donde descansa la guardiana."""
    r = Random(8)
    ancho, alto, canto = 76, 20, 6
    im = lienzo(ancho, alto + canto)
    p = im.load()

    def dentro(x, y, menos=0):
        return hypot((x + 0.5 - ancho / 2) / (ancho / 2 - menos), (y + 0.5 - alto / 2) / (alto / 2 - menos * 0.5)) <= 1

    for k in range(canto, -1, -1):
        for y in range(alto):
            for x in range(ancho):
                if not dentro(x, y):
                    continue
                if k == canto:
                    c = PIEDRA[0]
                elif k:
                    c = PIEDRA[2] if (x // 9 + k // 4) % 2 or k == 3 else PIEDRA[1]
                elif not dentro(x, y, 1):
                    c = PIEDRA[5] if y < alto / 2 else PIEDRA[4]
                elif not dentro(x, y, 5) and dentro(x, y, 7) and (x + y) % 11 > 1:
                    c = PIEDRA[2]
                else:
                    c = PIEDRA[3]
                p[x, y + k] = rgb(c) + (255,)
    for _ in range(26):
        x, y = r.randrange(10, ancho - 10), r.randrange(3, alto - 3)
        if dentro(x, y, 9):
            for k in range(r.randrange(1, 5)):
                p[x + k, y] = rgb(PIEDRA[2] if r.random() < 0.6 else PIEDRA[4]) + (255,)
    guardar(im, "plataforma")


if __name__ == "__main__":
    marcos()
    texturas()
    rotulo()
    repisa()
    plataforma()
    escenario("campamento-ancho", 480, 270, 176, (376, 52, 20),
              [(18, 58, 17, True), (70, 104, 14, False), (394, 112, 14, False), (441, 50, 18, True)],
              (104, 45, 6, {2, 3}))
    escenario("campamento-alto", 200, 400, 218, (148, 154, 16),
              [(4, 96, 15, True), (180, 118, 15, False)],
              (30, 33, 4, {2}))
    print("Interfaz generada en", SALIDA)
