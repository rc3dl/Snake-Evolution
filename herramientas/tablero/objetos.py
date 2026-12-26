"""Objetos del tablero a 16 × 16 reales. Genera objetos.png y objetos.json."""
import json, sys
from pathlib import Path
from lapiz import *
from paletas import MATERIALES as M
T = 16

def manzana(rampa, brillo=None):
    """rampa: contorno, sombra, medio, claro, punto de luz."""
    c = Lienzo(T, T)
    K, R, r, h, H = rampa
    for y in range(4, 15):
        for x in range(1, 15):
            dentro = min(hypot(x - 5, y - 8.3) / 4.1, hypot(x - 10, y - 8.3) / 4.1, hypot((x - 7.5) / 4.6, (y - 10.2) / 3.9)) <= 1
            if not dentro: continue
            v = (x - 4.5) * .55 + (y - 7) * .8
            c.punto(x, y, h if v < .2 else r if v < 3.9 else R)
    c.caja(3, 7, 2, 2, H); c.punto(5, 6, H); c.punto(3, 9, h)
    c.caja(7, 5, 2, 1, R)
    c.contorno(K)
    c.linea(8, 5, 8, 2, "#5b3520"); c.punto(9, 1, "#5b3520"); c.punto(8, 2, "#ab763f")
    c.texto(9, 1, [".KKKK.", "KgGGGK", "KggGK.", ".KKK.."], {"K": "#12301e", "g": "#3a7a4d", "G": "#8fd06a"})
    if brillo is not None:
        x, y, t = [(4, 6, 1), (4, 6, 2), (11, 11, 1), (11, 11, 2), (0, 0, 0), (0, 0, 0)][brillo]
        for k in range(-t, t + 1) if t else (): c.punto(x + k, y, "#ffffff"); c.punto(x, y + k, "#ffffff")
    return c

def cristal(f):
    c = Lienzo(T, T)
    arte = ["......aA......", ".....abAA.....", "....abbAAA....", "...abbbAAAd...", "..abbbBAAAdd..", "..cbbBBCAAdd..", "..ccBBBCCddd..", "..ccBBBCCdde..", "...cBBBCCde...", "....cBBCde....", ".....cBCe.....", "......ce......"]
    c.texto(1, 2, arte, {"a": "#ffffff", "b": "#c9f4fb", "A": "#8fe6f4", "B": "#5ad1e6", "C": "#3fb0c8", "c": "#7fdcec", "d": "#2a8f9e", "e": "#1c6470"})
    c.contorno("#0e3a44")
    x, y, t = [(5, 5, 1), (5, 5, 2), (11, 9, 1), (11, 9, 2), (0, 0, 0), (0, 0, 0)][f]
    for k in range(-t, t + 1) if t else (): c.punto(x + k, y, "#ffffff"); c.punto(x, y + k, "#ffffff")
    return c

def brocal(c):
    p = M["piedra"]
    for y in range(T):
        for x in range(T):
            d = hypot(x - 7.5, y - 7.5)
            if 5.6 < d < 8.2:
                c.punto(x, y, "#b9c6ae" if x + y < 11 else p[5] if x + y < 17 else p[4])
                if abs(sin(atan2(y - 7.5, x - 7.5) * 4)) < .14: c.punto(x, y, p[2])
            if 7.7 < d < 8.2 and x + y > 16: c.punto(x, y, p[2])

def trampilla(abierta, f=0):
    """Cerrada: madera y hierro con candado violeta. Abierta: pozo con remolino violeta."""
    c = Lienzo(T, T)
    md = M["madera"]
    V = ["#1a0f33", "#4a2c86", "#7b4bd8", "#b48cff", "#e6d6ff"]
    for y in range(2, 14):
        for x in range(2, 14):
            d, t = hypot(x - 7.5, y - 7.5), atan2(y - 7.5, x - 7.5)
            if d > 5.8: continue
            if abierta < 4:  # la tapa se abre partiéndose en dos hojas
                if abs(x - 7.5) < abierta * 1.6: c.punto(x, y, V[2] if d < 3 else V[1])
                else: c.punto(x, y, md[1] if x in (4, 7, 11) else md[4] if y < 5 else md[3])
            else:
                g = (t / (2 * pi) * 2 + d / 6 - f / 6) % 1
                c.punto(x, y, V[4] if d < 1.3 else V[3] if g < .3 and d > 1.8 else V[2] if g < .5 else V[1] if d > 2.5 else V[0])
    brocal(c)
    if abierta == 0:
        for y in (5, 10): c.caja(3, y, 10, 1, M["piedra"][4])
        c.texto(5, 5, ["..KK..", ".KvvK.", "KvVVvK", "KvVVvK", ".KvvK.", "..KK.."], {"K": V[0], "v": V[2], "V": V[3]})
    return c

def caja():
    md = M["madera"]
    c = Lienzo(T, T, md[3])
    for y in (3, 7, 11): c.caja(1, y, 14, 1, md[1])
    for y in (1, 4, 8): c.caja(3, y, 10, 1, md[4])
    c.linea(3, 11, 12, 2, md[4], 2); c.linea(4, 12, 13, 3, md[1])
    c.caja(0, 0, 16, 2, md[5]); c.caja(0, 0, 2, 13, md[4]); c.caja(14, 0, 2, 13, md[2]); c.caja(0, 11, 16, 2, md[4])
    c.caja(0, 13, 16, 3, md[1]); c.caja(0, 15, 16, 1, md[0]); c.caja(5, 13, 1, 2, md[0]); c.caja(10, 13, 1, 2, md[0])
    for x in (0, 13):
        c.caja(x, 0, 3, 3, M["piedra"][4]); c.punto(x + 1, 1, M["piedra"][5]); c.caja(x, 10, 3, 3, M["piedra"][4]); c.punto(x + 1, 11, M["piedra"][5])
    return c

def aviso_caja(f):
    """Dónde va a caer una caja: sombra que crece y esquinas rojas."""
    c = Lienzo(T, T)
    k = 5 - f * 1
    for y in range(k, T - k):
        for x in range(k, T - k):
            if (x + y) % 2 == 0: c.punto(x, y, "#0b0708")
    col = "#ff8a6a" if f % 2 else "#e4513a"
    for x, y, sx, sy in ((1, 1, 1, 1), (14, 1, -1, 1), (1, 14, 1, -1), (14, 14, -1, -1)):
        for j in range(4): c.punto(x + sx * j, y, col); c.punto(x, y + sy * j, col); c.punto(x + sx * j, y + sy, col); c.punto(x + sx, y + sy * j, col)
    return c

def rodillo(f):
    """Muro barredor: rodillo de hierro con púas; encaja consigo mismo en vertical."""
    p = ["#14171b", "#2f363e", "#566270", "#8795a1", "#d5dde0"]
    c = Lienzo(T, T)
    for x in range(3, 13):
        t = (x - 3) / 9
        c.caja(x, 0, 1, 16, p[2] if t < .15 else p[3] if t < .35 else p[2] if t < .65 else p[1])
    c.caja(2, 0, 1, 16, p[0]); c.caja(13, 0, 1, 16, p[0])
    for k in range(3):  # banda roja en espiral: gira
        for x in range(3, 13):
            y = (x + f * 4 + k * 16) % 16
            c.punto(x, y, "#e4513a"); c.punto(x, (y + 1) % 16, "#e4513a"); c.punto(x, (y + 2) % 16, "#8f2b1c")
    for y in (3, 11):
        yy = (y + (f % 2) * 4) % 16
        c.texto(12, yy - 2, ["K...", "sK..", "SsK.", "sK..", "K..."], {"K": p[0], "s": p[3], "S": p[4]})
        c.texto(0, yy - 2, ["..K", ".Ks", "KsS", ".Ks", "..K"], {"K": p[0], "s": p[3], "S": p[4]})
    return c

ROJA = ["#3a0d08", "#96281a", "#e24a2e", "#fb7d58", "#ffd6c2"]
ORO = ["#4a2a08", "#b8791b", "#f0b541", "#ffdc7a", "#ffffff"]
FILAS = {
    "manzana": ([manzana(ROJA)], 0),
    "manzana_dorada": ([manzana(ORO, f) for f in range(6)], 110),
    "cristal": ([cristal(f) for f in range(6)], 110),
    "trampilla_cerrada": ([trampilla(0)], 0),
    "trampilla_abriendo": ([trampilla(k) for k in range(5)], 70),
    "trampilla_abierta": ([trampilla(4, f) for f in range(6)], 100),
    "caja": ([caja()], 0),
    "caja_aviso": ([aviso_caja(f) for f in range(4)], 120),
    "rodillo": ([rodillo(f) for f in range(4)], 90),
}

if __name__ == "__main__":
    sal = Path(sys.argv[1] if len(sys.argv) > 1 else "out"); sal.mkdir(exist_ok=True)
    a, meta = Lienzo(6 * T, len(FILAS) * T), {}
    for i, (n, (fs, ms)) in enumerate(FILAS.items()):
        meta[n] = {"y": i * T, "fotogramas": len(fs), "ms": ms}
        for k, f in enumerate(fs): a.pegar(f, k * T, i * T)
    a.im.save(sal / "objetos.png", optimize=True)
    (sal / "objetos.json").write_text(json.dumps({"ancho": T, "alto": T, "ancla": [0, 0], "animaciones": meta}, indent=1, ensure_ascii=False))
