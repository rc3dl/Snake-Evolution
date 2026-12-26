#!/usr/bin/env python3
"""Guardianas del campamento: una por aspecto, con los mismos 37 fotogramas que la original.

Uso:  python3 generar_guardianas.py [carpeta_de_salida] [id ...]

Reutiliza la espiral, las poses, la luz y la limpieza de generar_serpiente.py. Cada criatura decide
su piel, su grosor, su cabeza, lo que le crece por el cuerpo y qué abre cuando amenaza (el equivalente
a la capucha de la cobra). El orden de los fotogramas no cambia, así que sirve el mismo .json.
"""
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generar_serpiente as g  # noqa: E402

LADO = g.LADO
A, B, BOCA, C, D = range(5)                               # rampas: piel, dibujo, boca y dos de adorno
TAU = 2 * math.pi

# Los nombres de color de la original siguen valiendo (v = piel, o = dibujo); se añaden c, d y luz.
EXTRA = [f'{r}{i}' for r in 'cd' for i in range(6)] + ['luz', 'luz2']
for _n in EXTRA:
    g.NOMBRES.append(_n)
    g.ID[_n] = len(g.NOMBRES)
RAMPA_C = np.array([g.ID[f'c{i}'] for i in range(6)])
RAMPA_D = np.array([g.ID[f'd{i}'] for i in range(6)])


def tabla(colores):
    t = np.zeros((len(g.NOMBRES) + 1, 4), np.uint8)
    for n in g.NOMBRES:
        h = colores.get(n) or g.PALETA.get(n) or '#ff00ff'
        t[g.ID[n]] = [int(h[i:i + 2], 16) for i in (1, 3, 5)] + [255]
    return t


def paleta(contorno, a, b, c=None, d=None, **sueltos):
    p = {'contorno': contorno, **sueltos}
    for r, tonos in (('v', a), ('o', b), ('c', c or b), ('d', d or c or b)):
        p.update({f'{r}{i}': t for i, t in enumerate(tonos.split())})
    return p


# ---------------------------------------------------------------------------
# Piezas sueltas con profundidad: todas se tapan entre sí y con el cuerpo
# ---------------------------------------------------------------------------
def poner(L, ventana, m, z, n, rampa, aj, tinta=None, pieza=g.ADORNO):
    m = m & (z > L.z[ventana])
    L.z[ventana][m] = z[m]
    L.n[ventana][m] = n[m]
    L.rampa[ventana][m] = np.broadcast_to(rampa, m.shape)[m]
    L.ajuste[ventana][m] = np.broadcast_to(aj, m.shape)[m]
    L.pieza[ventana][m] = pieza
    L.tinta[ventana][m] = g.ID[tinta] if tinta else 0


def recorte(x0, y0, x1, y1):
    x0, y0, x1, y1 = max(0, int(x0)), max(0, int(y0)), min(LADO, int(x1) + 2), min(LADO, int(y1) + 2)
    if x0 >= x1 or y0 >= y1:
        return None, None, None
    X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    return (slice(y0, y1), slice(x0, x1)), X, Y


MARGEN, PISO = 3, 154                                    # nada toca el borde ni baja de la losa


def bola(L, p, r, rampa=A, aj=0.0, tinta=None, rz=None, pieza=g.ADORNO):
    p = (np.clip(p[0], r + 2, LADO - r - 2), np.clip(p[1], r + 2, PISO - r), p[2])
    v, X, Y = recorte(p[0] - r, p[1] - r, p[0] + r, p[1] + r)
    if v is None:
        return
    dx, dy = (X - p[0]) / r, (Y - p[1]) / r
    q = 1 - dx * dx - dy * dy
    nz = np.sqrt(np.maximum(q, 0))
    poner(L, v, q > 0, p[2] + (rz or r) * nz, np.stack([dx, dy, nz], 2), rampa, aj, tinta, pieza)


def tubo(L, puntos, r0, r1, rampa=A, aj=0.0, n=40, anillos=0, pieza=g.ADORNO):
    """Tubo curvo que pasa por los puntos y adelgaza de r0 a r1; con anillos, estrías."""
    for i, p in enumerate(g.catmull(puntos, n)):
        t = i / (n - 1)
        raya = anillos and (t * anillos) % 1 < 0.3
        bola(L, p, r0 + (r1 - r0) * t, rampa, aj - (1.6 if raya else 0), pieza=pieza)


def hoja(L, raiz, punta, ancho, rampa=A, aj=0.0, forma=1.0, nervio=True, rampa2=None, desde=1.1, filo=None, tinta=None):
    """Lámina entre dos puntos: pluma, pétalo, aleta, esquirla o llama.

    forma: posición del máximo (menos de 1, cerca de la raíz; más de 1, cerca de la punta).
    rampa2/desde: color de la punta. filo: ajuste de luz del borde.
    """
    raiz, punta = np.array(raiz, float), np.asarray(punta, float)
    raiz[:2] = np.clip(raiz[:2], 9, LADO - 9)
    k = 1.0                                               # si se sale, se acorta sin torcerse
    for e, tope in ((0, LADO - MARGEN), (1, PISO)):
        d = punta[e] - raiz[e]
        if punta[e] < MARGEN and d < 0:
            k = min(k, (raiz[e] - MARGEN) / -d)
        elif punta[e] > tope and d > 0:
            k = min(k, (tope - raiz[e]) / d)
    punta = raiz + (punta - raiz) * max(k, 0.0)
    ancho *= 0.4 + 0.6 * max(k, 0.0)
    eje = punta[:2] - raiz[:2]
    largo = float(np.hypot(*eje))
    if largo < 1.5:
        return
    eje /= largo
    perp = np.array([-eje[1], eje[0]])
    if perp @ g.LUZ[:2] < 0:
        perp = -perp                                      # lado positivo = el que mira a la luz
    e = ancho + 1
    v, X, Y = recorte(min(raiz[0], punta[0]) - e, min(raiz[1], punta[1]) - e,
                      max(raiz[0], punta[0]) + e, max(raiz[1], punta[1]) + e)
    if v is None:
        return
    dx, dy = X - raiz[0], Y - raiz[1]
    t = (dx * eje[0] + dy * eje[1]) / largo
    s = dx * perp[0] + dy * perp[1]
    tt = np.clip(t, 0, 1)
    perfil = np.maximum(np.sin(tt ** forma * math.pi * 0.94 + 0.19 * (1 - tt)), 0) ** 0.8
    medio = np.maximum(ancho * perfil, 0.55)
    m = (t >= 0) & (t <= 1) & (np.abs(s) < medio)
    n = np.zeros(X.shape + (3,))
    lado = np.where(s > 0, 0.55, -0.45)
    n[..., 0], n[..., 1] = perp[0] * lado, perp[1] * lado
    n[..., 2] = 0.8
    aju = np.full(X.shape, aj, float)
    if nervio:
        aju[np.abs(s) < 0.6] -= 1.2
    if filo is not None:
        aju[medio - np.abs(s) < 1.3] += filo
    poner(L, v, m, raiz[2] + (punta[2] - raiz[2]) * tt, n, np.where(t > desde, rampa if rampa2 is None else rampa2, rampa), aju, tinta)


def llama(L, raiz, direccion, largo, ancho, reloj, semilla=0):
    """Lengua de fuego de tres capas; la punta baila con el reloj."""
    raiz = np.asarray(raiz, float)
    d = np.array(direccion, float)
    d /= np.hypot(*d) + 1e-9
    vaiven = math.sin(reloj * TAU + semilla * 1.9)
    latido = 1 + 0.16 * math.cos(reloj * TAU * 2 + semilla * 2.3)
    for k, (kl, kw, tono) in enumerate(((1.0, 1.0, 'c1'), (0.74, 0.72, 'c3'), (0.46, 0.44, 'c5'))):
        l = largo * kl * latido
        p = raiz + np.array([d[0] * l + d[1] * vaiven * l * 0.22, -d[1] * l + d[0] * vaiven * l * 0.22, 0])
        hoja(L, raiz + [0, 0, k * 0.6], p + [0, 0, k * 0.6], ancho * kw, C, 0, 0.55, False, tinta=tono)


# ---------------------------------------------------------------------------
# Cuerpo
# ---------------------------------------------------------------------------
class Cuerpo:
    """Curva del cuerpo con sus marcos: i de 0 (punta de la cola) a total (nuca)."""

    def __init__(self, pose, grosor):
        self.P, self.r0, self.D = g.curva_cuerpo(pose)
        P = self.P
        T = np.gradient(P, axis=0)
        ds = np.linalg.norm(T, axis=1)
        self.T = T / (ds[:, None] + 1e-9)
        self.D = self.D - self.T * (self.D * self.T).sum(1)[:, None]
        self.D /= np.linalg.norm(self.D, axis=1)[:, None] + 1e-9
        self.B = np.cross(self.T, self.D)
        # el dibujo va pegado a la piel, medido con el cuerpo quieto (igual que en la original)
        Pq, rq, _ = g.curva_cuerpo(dict(pose, amp=0.0, alza=0.0))
        dq = np.linalg.norm(np.gradient(Pq, axis=0), axis=1) / np.maximum(rq, 4.0)
        quieta = np.cumsum(dq[420:1918])
        f = np.cumsum(ds / np.maximum(self.r0, 4.0))
        f -= f[419]
        f[1918:] += quieta[-1] - f[1917]
        f[420:1918] = quieta
        self.fase = f
        self.total = len(P)
        self.k = np.array([grosor(self, i) for i in range(self.total)])
        self.r = self.r0 * self.k

    def piel(self, i, ang, k=1.0):
        """Punto de la superficie en el ángulo dado (0 = lomo)."""
        return self.P[i] + self.r0[i] * k * (math.cos(ang) * self.D[i] + math.sin(ang) * self.B[i])

    def fuera(self, i, ang):
        return math.cos(ang) * self.D[i] + math.sin(ang) * self.B[i]

    def marcas(self, periodo, desde=0, hasta=None, corre=0.0):
        """Índices en los que empieza cada tramo del dibujo."""
        c = np.floor(self.fase / periodo + corre)
        idx = np.where(np.diff(c) > 0)[0] + 1
        return [int(i) for i in idx if desde <= i < (hasta or self.total)]


def pintar_cuerpo(L, cu, criatura):
    g0 = np.clip((np.arange(cu.total) - 419) / 1500, 0, 1)
    cuello = np.clip((np.arange(cu.total) - 1919) / 150, 0, 1)
    apoyo = 0.80 + 0.20 * g.suave((g0 - 0.2) / 0.2)
    for i in range(cu.total):
        x, y, z = cu.P[i]
        r = cu.r[i]
        v, X, Y = recorte(x - r, y - r, x + r, y + r)
        if v is None or r < 0.8:
            continue
        dx, dy = (X - x) / r, (Y - y) / r
        if apoyo[i] < 1:
            dy = np.where(dy > 0, dy / apoyo[i], dy)
        q = 1 - dx * dx - dy * dy
        nz = np.sqrt(np.maximum(q, 0))
        zz = z + r * nz
        m = (q > 0) & (zz > L.z[v])
        if not m.any():
            continue
        N = np.stack([dx, dy, nz], 2)
        a = np.arctan2(N @ cu.B[i], N @ cu.D[i])
        rampa, aj = criatura.piel(cu, i, a, cu.fase[i])
        L.z[v][m] = zz[m]
        L.n[v][m] = N[m]
        L.pieza[v][m] = g.CUERPO
        L.u[v][m] = i / cu.total
        L.tinta[v][m] = 0
        L.rampa[v][m] = np.broadcast_to(rampa, a.shape)[m]
        L.ajuste[v][m] = (np.broadcast_to(aj, a.shape) + 0.9 * cuello[i])[m]


# ---------------------------------------------------------------------------
# Criatura base: todo lo que una guardiana puede cambiar
# ---------------------------------------------------------------------------
class Criatura:
    colores = {}
    mandibula = (1.0, 1.0)                                # largo y ancho
    rampa_mandibula, aj_mandibula = B, 1.0
    ojos = ((1, 8.2, 8.2), (-1, 5.4, 7.8))                # lado, semiancho, semialto
    ojo_en = (15, 13.2, 2.5)
    colmillos = ((-6.8, 26), (8.5, 25))
    con_lengua = True

    def grosor(self, cu, i):
        return 1.0

    def piel(self, cu, i, a, fase):
        return A, 0.0

    def craneo(self, p):
        return g.sdf_craneo(p)

    def piel_cabeza(self, p, n):
        return np.zeros(p.shape[:-1], np.int8), np.zeros(p.shape[:-1], np.float32)

    def en_cuerpo(self, L, cu, pose):
        """Lo que crece por el cuerpo."""

    def abrir(self, L, cu, pose, ejes):
        """Lo que despliega al amenazar (se dibuja detrás de la cabeza)."""

    def adornos(self, L, pose, ejes, en):
        """Lo que lleva en la cabeza. `en(f, s, u)` da el punto en pantalla con su profundidad."""

    def pintar_ojos(self, L, pose, ejes, en):
        e = pose['esc']
        for lado, rx, ry in self.ojos:
            x, y, _ = en(self.ojo_en[0], self.ojo_en[1] * lado, self.ojo_en[2])
            g.pintar_ojo(L, x, y, rx * e, ry * e, lado, pose)


def pintar_cabeza(L, cu, pose, c):
    ejes = g.base_cabeza(pose)

    def en(f, s, u):
        return np.array(g.proyectar(pose, ejes, (f, s, u)))
    h = 48 * pose['esc']
    caja = (max(0, int(pose['x'] - h)), max(0, int(pose['y'] - h)),
            min(LADO, int(pose['x'] + h)), min(LADO, int(pose['y'] + h)))
    c.abrir(L, cu, pose, ejes)

    ab = math.radians(pose['boca'])
    kf, ks = c.mandibula
    escala = np.array([1 / kf, 1 / ks, 1], np.float32)
    m, p, n, z = g.marchar(lambda q: g.sdf_mandibula(q * escala, ab)[0] * min(kf, ks, 1), L, pose, ejes, caja)
    q = g.sdf_mandibula(p * escala, ab)[1]
    dentro = (q[..., 2] > g.linea_boca(q[..., 0]) - 1.2) & (pose['boca'] > 2) & (g.elip(q, (7, 0, -9), (23, 13.5, 20)) < 0)
    rampa = np.where(dentro, BOCA, c.rampa_mandibula).astype(np.int8)
    lengua = dentro & (np.abs(q[..., 1]) < 7.5) & (q[..., 0] < 24)
    aj = np.where(dentro, np.where(lengua, 1.7, -0.6), c.aj_mandibula)
    aj = np.where(lengua & (np.abs(q[..., 1]) < 0.9) & (q[..., 0] < 19), 0.0, aj)
    aj = np.where(dentro & (q[..., 0] < 3), aj - 1.8, aj)
    g.volcar(L, caja, m, z, n, rampa, aj, g.MANDIBULA)
    if pose['boca'] > 4:
        a2 = ab * 0.5

        def garganta(q):
            co, se = math.cos(a2), math.sin(a2)
            f = (q[..., 0] + 14) * co - (q[..., 2] + 7) * se
            u = (q[..., 0] + 14) * se + (q[..., 2] + 7) * co
            return g.elip(np.stack([f, q[..., 1] / ks, u], -1), (6, 0, 0), (12, 14.5, 3 + 22 * math.sin(a2))) * min(ks, 1)
        m, p, n, z = g.marchar(garganta, L, pose, ejes, caja)
        g.volcar(L, caja, m, z - 1, n, np.full(m.shape, BOCA, np.int8), np.full(m.shape, -9.0), g.MANDIBULA)

    m, p, n, z = g.marchar(c.craneo, L, pose, ejes, caja)
    rampa, aj = c.piel_cabeza(p, n)
    bajo = (n @ ejes[2].astype(np.float32)) < -0.75
    pal = bajo & (p[..., 2] < -4) & (g.elip(p, (4, 0, -9), (25 * kf, 16 * ks, 12)) < 0)
    rampa[pal] = BOCA
    aj[pal] = -0.5
    g.volcar(L, caja, m, z, n, rampa, aj, g.CABEZA)
    c.adornos(L, pose, ejes, en)
    for s, f in c.colmillos:
        k = pose['colmillo'] * getattr(c, 'colmillo', 1.0)
        a1, b1, t1 = en(f, s - 2.3, -8.5), en(f, s + 2.3, -8.5), en(f - 1, s, -8.5 - 8 * k)
        if a1[0] > b1[0]:
            a1, b1 = b1, a1
        mx = ((a1[0] + b1[0]) / 2 + 0.6, (a1[1] + b1[1]) / 2)
        zc = max(a1[2], b1[2]) + 3
        g.poligono(L, [a1[:2], t1[:2], mx], 'm1', zc)
        g.poligono(L, [mx, t1[:2], b1[:2]], 'm0', zc)
    c.pintar_ojos(L, pose, ejes, en)
    if c.con_lengua:
        g.pintar_lengua(L, pose, ejes, ab)


def espejo(p):
    q = p.copy()
    q[..., 1] = np.abs(q[..., 1])
    return q


def cortar_boca(d, p):
    return g.interseca(d, g.linea_boca(p[..., 0]) - p[..., 2], 1.2)


def nuca(pose, dx=0, dy=0, dz=0):
    return np.array([pose['x'] - 4 + dx, pose['y'] + 6 + dy, 44.0 + dz])


def abanico(pose):
    """0 en reposo, 1 con la amenaza completa."""
    return float(np.clip(pose['capucha'], 0, 1.1))


def rayo(p, grados, largo, dz=0):
    a = math.radians(grados)                              # 0 = derecha, 90 = arriba
    return p + np.array([math.cos(a) * largo, -math.sin(a) * largo, dz])


# ---------------------------------------------------------------------------
# Las ocho
# ---------------------------------------------------------------------------
class Brasa(Criatura):
    """Salamandra: placas de carbón con grietas vivas, branquias de fuego, manos y cola encendida."""
    colores = paleta('#1c0812', '#3c0f1c #6e1c1a #a83216 #e25f1e #fb8c34 #ffb65a #ffe09a',
                     '#150c16 #22141e #342028 #4a2e34 #68453f #8f6652',
                     '#8e1c12 #d43c14 #f2701c #ffa02c #ffd04a #fff4b4', '#6a2418 #a84a22 #d9803a #f4ae5c #ffd48a #fff0c4',
                     r1='#c04a18', r2='#ff9a3c', e1='#ff8a1e', e2='#ffd23a', e3='#fff6b0')
    rampa_mandibula, aj_mandibula = D, 0.6
    mandibula = (0.94, 1.2)
    ojo_en, ojos = (12, 18.5, 6), ((1, 7.8, 7.8), (-1, 4.6, 7.2))
    colmillos = ((-9, 22), (11, 21))
    colmillo = 0.7

    def piel(self, cu, i, a, fase):
        aa = np.abs(a)
        d = abs((fase / 1.25) % 1 - 0.5) * 2
        borde = np.maximum(d / 0.80, aa / 1.08)
        rampa = np.where(borde < 1, B, np.where(aa > 1.75, D, A))
        aj = np.where(borde < 0.62, 0.9, np.where(borde < 1, 0.0, np.where(borde < 1.2, 1.6, 0.0)))
        if i < 130:
            return C, 1.2
        return rampa, aj

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-3, 0, 1), (21, 26, 14))
        d = g.une(d, g.elip(q, (17, 0, -3), (16, 19, 8.5)), 6)
        d = g.une(d, g.elip(q, (9, 17, 8), (9, 8, 7)), 3)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        borde = np.maximum(np.abs(f + 1) / 14, s / (8.5 + 0.12 * (f + 10)))
        arriba = u > 3
        rampa[(borde < 1) & arriba] = B
        aj[(borde < 1) & arriba] = 0.7
        aj[(borde >= 1) & (borde < 1.22) & arriba] = 1.5
        return rampa, aj

    def en_cuerpo(self, L, cu, pose):
        t = pose['reloj']
        llama(L, cu.P[6] + [0, 2, 3], (-0.1, 1), 25, 7.5, t, 1)
        llama(L, cu.P[30] + [-1, 2, 2], (-0.9, 0.8), 14, 5, t, 3)
        for j, i in enumerate(cu.marcas(1.25, 700, 1900)):
            llama(L, cu.piel(i, 0, 0.9), cu.D[i][:2] * [1, -1] + [0, 0.8], 11, 4, t, j)
        # manos apoyadas en la segunda vuelta
        for lado in (-1, 1):
            h = np.array([84 + 15 * lado, 87.0, 40.0])
            m = np.array([84 + 27 * lado, 99.0, 56.0])
            p = np.array([84 + 25 * lado, 109.0, 62.0])
            tubo(L, [h, m, p], 5.5, 4.2, A, 0.4)
            for k in (-1, 0, 1):
                tubo(L, [p, p + [k * 4.6 + lado, 3.5, 3]], 2.3, 1.9, B, 1.6, n=8)

    def abrir(self, L, cu, pose, ejes):
        a, t = abanico(pose), pose['reloj']
        e = pose['esc']
        for lado in (-1, 1):
            base = nuca(pose, lado * 17 * e, -4, -2)
            for k, ang in enumerate((58, 24, -10)):
                ang = ang if lado > 0 else 180 - ang
                r = math.radians(ang)
                llama(L, base + [0, k * 6 - 4, 0], (math.cos(r), math.sin(r)), (15 + 15 * a) * (1 - 0.12 * k), 5 + 2 * a, t, k + 4 * lado)

    def adornos(self, L, pose, ejes, en):
        t = pose['reloj']
        for k, (f, s, l) in enumerate(((-9, -10, 13), (-9, 10, 14), (-6, 0, 21))):
            llama(L, en(f, s, 12), (0.1 * s / 9 - 0.12, 1), l * (1 + 0.35 * pose['corona']) * pose['esc'], 5 * pose['esc'], t, k)


class Escarcha(Criatura):
    """Dragón: cuerpo tallado en facetas, cuernos largos y alas de hielo que se abren."""
    colores = paleta('#0a1230', '#16255c #1f4488 #2f70b8 #559fdc #8accf4 #c4edff #ffffff',
                     '#22356e #3a62a6 #6a9ed6 #a4d2f2 #dcf5ff #ffffff', '#3b3f7a #5f74b4 #90b0e0 #c0dcf6 #ecfaff #ffffff',
                     '#5a5648 #8c8468 #c0b68e #e6deb8 #fbf6dc #ffffff',
                     r1='#7a86b8', r2='#e8b48c', b0='#141040', b1='#2c2a78', b2='#4a62c8', b3='#8ab4f4',
                     e1='#2aa8e0', e2='#7ff0ff', e3='#e4ffff', f1='#6a5cff', f2='#b49cff', f3='#ffffff')
    ojo_en, ojos = (13, 12.4, 4), ((1, 7.2, 6.4), (-1, 4.6, 6.2))
    mandibula = (1.08, 0.86)

    def piel(self, cu, i, a, fase):
        aa = np.abs(a)
        c = (fase / 1.45) % 1.0
        rombo = abs(c - 0.5) * 2 + aa / 1.0
        # cuatro facetas por rombo, cada una con su tono
        cara = np.where(c < 0.5, np.where(a < 0, 1.3, 0.2), np.where(a < 0, 0.4, -0.9))
        rampa = np.where(rombo < 0.9, B, np.where(aa > 1.95, C, A))
        aj = np.where(rombo < 0.9, cara, np.where(rombo < 1.06, -1.4, np.where((c * 2) % 1 < 0.5, 0.3, -0.5)))
        aj = np.where(aa > 1.95, np.where((fase / 0.7) % 1 < 0.2, -1.5, 0.3), aj)
        return rampa, aj

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-4, 0, 3), (19, 19, 15))
        d = g.une(d, g.elip(q, (-7, 14, -4), (13, 9, 9)), 4)
        d = g.une(d, g.elip(q, (22, 0, -3.5), (17, 10.5, 8)), 4)
        d = g.une(d, g.elip(q, (32, 5, 1), (4.5, 4, 4)), 2)
        d = g.une(d, g.elip(q, (12, 11.5, 11), (9, 6, 3.4)), 2)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        banda = (s < 5.5 - 0.1 * f) & (u > 0) & (f < 24)
        rampa[banda] = B
        aj[banda] = np.where(((f[banda] + 30) / 7) % 1 < 0.22, -1.5, np.where(p[..., 1][banda] > 0, 0.9, -0.3))
        return rampa, aj

    def en_cuerpo(self, L, cu, pose):
        for j, i in enumerate(cu.marcas(1.45, 60, 1915)):
            l = 6 + 5 * min(1, i / 700) + (2 if j % 2 else 0)
            q = cu.piel(i, 0, 0.92)
            hoja(L, q, q + cu.D[i] * l + [-2, -3.5, 2], 3.1, B, 0.6, 0.5)
        q = cu.P[4]
        for ang, l in ((250, 13), (215, 10), (290, 10)):
            hoja(L, q, rayo(q, ang, l, 1), 3, B, 0.6, 0.6)

    def abrir(self, L, cu, pose, ejes):
        a = abanico(pose)
        for lado in (-1, 1):
            base = nuca(pose, lado * 7, 16, -8)
            puntas = []
            for k in range(5):
                ang = (66 - k * 27) * (0.25 + 0.75 * a) - 62 * (1 - a)
                largo = (22 + 36 * a) * (1 - 0.09 * abs(k - 1))
                puntas.append(rayo(base, ang if lado > 0 else 180 - ang, largo, -k * 0.5))
            for k in range(4):                            # membrana entre varillas
                valle = base + (puntas[k] + puntas[k + 1] - 2 * base) * 0.40
                borde = [base[:2], (base + (puntas[k] - base) * 0.92)[:2], valle[:2], (base + (puntas[k + 1] - base) * 0.92)[:2]]
                g.poligono(L, borde, ('v4', 'v3', 'v4', 'v2')[k] if lado < 0 else ('v3', 'v4', 'v2', 'v3')[k], base[2] - 3)
            for k, q in enumerate(puntas):
                hoja(L, base, q, 2.7, B, 0.8, 0.7)

    def adornos(self, L, pose, ejes, en):
        k = 1 + 0.12 * pose['corona']
        for s in (-1, 1):
            tubo(L, [en(-6, 10 * s, 13), en(-14, 18 * s, 20), en(-22, 29 * s, 22), en(-26, 36 * s, 29 * k)],
                 4.4 * pose['esc'], 0.9, D, 0.5, n=60, anillos=7)
            for j in range(3):
                q = en(-12 + 3 * j, 21 * s, -2 - 5 * j)
                hoja(L, q, en(-27 + 4 * j, 28 * s, -3 - 8 * j), 3 * pose['esc'], B, 0.4, 0.6)
        for f, l in ((-4, 10), (4, 7)):
            hoja(L, en(f, 0, 14), en(f - 7, 0, 16 + l * k), 3.2 * pose['esc'], B, 0.8, 0.5)


class Hueso(Criatura):
    """Osamenta: costillas alrededor de una sombra, calavera con fuego fatuo y corona rota."""
    colores = paleta('#120c18', '#3a2e3c #64524e #937d68 #c2ad88 #e4d5b0 #f7eed2 #ffffff',
                     '#110b1a #171024 #1f1730 #2a2142 #382e56 #4c4472', '#0c4a40 #14805a #34c078 #7cf0a0 #c4ffd0 #ffffff',
                     '#4a3438 #7c5a44 #b08a4c #d8b864 #f2dc92 #fff6cc',
                     r1='#6a5040', r2='#c08a5a', b0='#0c0814', b1='#1c1428', b2='#2e8a5c', b3='#7cf0a0', luz='#8dffb0', luz2='#e6fff0')
    rampa_mandibula, aj_mandibula = A, 0.5
    mandibula = (0.98, 0.92)

    def grosor(self, cu, i):
        return 0.80

    def piel(self, cu, i, a, fase):
        if i < 40:
            return A, 0.4
        return B, -0.4

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-5, 0, 5), (19, 20, 15.5))
        d = g.une(d, g.elip(q, (0, 15, -5), (14, 7, 5.5)), 4)
        d = g.une(d, g.elip(q, (20, 0, -3), (14, 11, 8)), 4)
        d = g.une(d, g.elip(q, (11, 13, 11.5), (8, 7, 3)), 2)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        hueco = ((f - 26) / 5) ** 2 + ((s - 4.2) / 2.6) ** 2 < 1       # nariz
        hueco |= ((f + 5) / 7) ** 2 + ((u + 3) / 3.4) ** 2 < 1         # sien
        hueco &= (u > -6)
        rampa[hueco] = B
        aj[hueco] = -3
        grieta = (np.abs(p[..., 1] - 5 - 2 * np.sign(np.sin(f * 0.9))) < 0.7) & (f < 6) & (u > 8)
        aj[grieta] -= 2.2
        return rampa, aj

    def en_cuerpo(self, L, cu, pose):
        for i in cu.marcas(0.98, 40):                     # vértebras
            r = cu.r0[i]
            bola(L, cu.piel(i, 0, 0.74), max(1.8, r * 0.40), A, 0.3)
            if 6 < r and i > 1500:
                q = cu.piel(i, 0, 0.9)
                hoja(L, q, q + cu.D[i] * r * 0.42 + [0, -1.5, 1], 1.7, A, 0.6, 0.5, False)
        for i in cu.marcas(0.98, 170, 2300):         # costillas
            r = cu.r0[i]
            fin = 2.0 if i > 560 else 1.75
            for s in (-1, 1):
                for a in np.linspace(0.25, fin, 15):
                    k = 0.96 - 0.05 * (a > fin - 0.3)
                    bola(L, cu.piel(i, s * a, k), 1.0 + r * 0.115, A, 0.5 - 0.45 * a)

    def abrir(self, L, cu, pose, ejes):
        a = abanico(pose)
        for lado in (-1, 1):
            if a > 0.2:
                p = nuca(pose, lado * 4, 20, -12)
                hoja(L, p + [0, 20, 0], p + [lado * 26 * a, -22, 0], 15 * a, B, 0.3, 0.9, False)
            for k in range(5):
                y = pose['y'] + 8 + k * 7.5
                l = (9 + 29 * a) * (1, 1.06, 1, 0.84, 0.62)[k]
                b = np.array([pose['x'] - 5 - k * 1.6, y, 40.0])
                tubo(L, [b, b + [lado * l * 0.62, -7 - 3 * a, 2], b + [lado * l, 3 + 3 * a, 3]], 2.3, 1.2, A, 0.3, n=34)

    def adornos(self, L, pose, ejes, en):
        e = pose['esc']
        k = 1 + 0.3 * pose['corona']
        for f, s, l in ((-6, -13, 8), (-5, -6.5, 12), (-3, 0.5, 15), (-5, 7.5, 5), (-6, 14, 9)):
            hoja(L, en(f, s, 14 - abs(s) * 0.12), en(f - 3, s * 1.2, 17 + l * k), 4.2 * e, D, 0.6, 0.45, False)
        for f, s in ((31, -5.5), (31.5, -1.5), (31, 2.5), (29, 6), (24, 9.5), (18, 12), (11, 14)):   # dientes
            a = en(f, s, -8)
            hoja(L, a + [0, -1, 3], a + [0, 4.5 * e, 3], 1.7 * e, A, 1.5, 0.5, False)

    colmillos = ((-7.5, 27), (8.5, 26))

    def pintar_ojos(self, L, pose, ejes, en):
        e, furia, cierre = pose['esc'], pose['fuego'], pose['parpado']
        for lado, rx, ry in ((1, 8.8, 8.6), (-1, 5.6, 8.0)):
            x, y, _ = en(14, 13 * lado, 2.5)
            x, y = round(x), round(y)
            X, Y = np.meshgrid(np.arange(LADO) + 0.5 - x, np.arange(LADO) + 0.5 - y)
            X = X * lado
            cuenca = (np.abs(X / (rx * e)) ** 2.3 + np.abs(Y / (ry * e)) ** 2.3 < 1)
            cuenca &= Y > -ry * e * (0.95 - 0.55 * furia) + (0.45 * X if furia > 0.5 else 0)
            L.tinta[cuenca] = g.ID['contorno']
            L.pieza[cuenca] = g.ADORNO
            r = (3.3 + 1.6 * furia) * e * (1 - 0.8 * cierre)
            alto = r * (1.0 + 0.5 * furia)
            for kk, tono in ((1.0, 'c2'), (0.72, 'luz'), (0.38, 'luz2')):
                f = (X / (r * kk * min(1, rx / 7))) ** 2 + ((Y - 1) / (alto * kk * (1 - 0.7 * cierre))) ** 2 < 1
                L.tinta[f & cuenca] = g.ID[tono]


class Amatista(Criatura):
    """Ciempiés geoda: placas redondas, decenas de patas, tenazas, antenas y racimos de cristal."""
    colores = paleta('#160824', '#241046 #3f1a70 #6030a0 #8a4ccc #b478ee #dcb0ff #fbeaff',
                     '#5c1c66 #963a8e #d060b4 #ff92d0 #ffc6ea #ffffff', '#3a1a64 #6a3ac0 #9a6cf0 #c8a4ff #ecdcff #ffffff',
                     '#5a2440 #8e4058 #c46a74 #ee9a92 #ffc8b4 #ffeada',
                     r1='#80406a', r2='#f09a7a', e1='#ff5ab0', e2='#ffa8dc', e3='#fff0fa')
    rampa_mandibula, aj_mandibula = D, 0.2
    mandibula = (0.80, 0.86)
    ojo_en, ojos = (13, 15, 3), ((1, 8.8, 9), (-1, 5.6, 8.4))
    colmillos = ()

    def grosor(self, cu, i):
        c = (cu.fase[i] / 1.12) % 1
        return 0.72 + 0.30 * math.sin(math.pi * c) ** 0.55

    def piel(self, cu, i, a, fase):
        aa = np.abs(a)
        c = (fase / 1.12) % 1
        rampa = np.where(aa > 1.7, D, A)
        aj = np.where((c < 0.15) | (c > 0.95), -3.2, np.where(c > 0.72, 0.9, 0.0)) * np.ones_like(a)
        aj = np.where((aa > 1.58) & (aa <= 1.7), -1.5, aj)
        return rampa, aj

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-2, 0, 2), (22, 22, 16.5))
        d = g.une(d, g.elip(q, (12, 0, -4), (15, 14, 9)), 6)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        aj[(np.abs(f + 4) < 1.1) & (u > 2)] = -2
        hocico = (f > 19) & (u < 1)
        rampa[hocico] = D
        aj[hocico] = 0.6
        return rampa, aj

    def en_cuerpo(self, L, cu, pose):
        fase = pose['resp']
        for j, i in enumerate(cu.marcas(1.12, 150, 1880, 0.5)):
            r = cu.r0[i]
            quieta = i < 620                              # la vuelta que toca el suelo no patalea
            paso = 0 if quieta else math.sin(fase - j * 1.3) * 1.6
            for s in (-1, 1):
                a = (1.38 if quieta else 1.0) * s
                q = cu.piel(i, a, 0.92)
                fu = cu.fuera(i, a)
                rod = q + fu * r * 0.36 + [0, -1, 2] + cu.T[i] * paso
                pie = rod + fu * r * 0.10 + [0, 0.42 * r, 1] + cu.T[i] * paso
                tubo(L, [q, rod, pie], 1.9, 1.0, D, 0.7, n=16)
            if j % 2 == 0 and r > 7:                      # racimo de cristal en el lomo
                q = cu.piel(i, 0, 0.86)
                d = cu.D[i]
                for da, l in ((-0.55, 0.62), (0.5, 0.7), (0.0, 1.0)):
                    v = d + cu.T[i] * da
                    hoja(L, q + cu.T[i] * da * 3, q + v * r * l * 0.82 + [0, -2, 2 + 2 * l], 3.4 * l + 0.6, B, 0.7, 0.75, rampa2=B)
        for s in (-1, 1):
            q = cu.P[2]
            tubo(L, [q, q + [-3 * s, 7, 1], q + [-7 * s - 1, 13, 1]], 1.8, 0.9, D, 0.6, n=18)

    def abrir(self, L, cu, pose, ejes):
        a = abanico(pose)
        for lado in (-1, 1):
            for k in range(5):
                ang = 82 - k * 27
                b = nuca(pose, lado * 5, 10 + 3 * k, -6 + k)
                l = (12 + 34 * a) * (1, 0.94, 1, 0.8, 0.62)[k]
                hoja(L, b, rayo(b, ang if lado > 0 else 180 - ang, l), 3.2 + 3.0 * a, B if k % 2 == 0 else C, 0.5, 0.95)

    def adornos(self, L, pose, ejes, en):
        e, k = pose['esc'], 1 + 0.3 * pose['corona']
        for f, s, l, w in ((-10, -9, 11, 3.6), (-10, 10, 12, 3.8), (-6, -3.5, 19, 4.6), (-4, 5, 14, 4)):
            hoja(L, en(f, s, 13), en(f - 4, s * 1.5, 14 + l * k), w * e, B, 0.7, 0.8)
        vaiven = 3 * math.sin(pose['resp'] - 1)
        for s in (-1, 1):
            tubo(L, [en(14, 7 * s, 13), en(20, 12 * s, 25 + vaiven), en(26, 22 * s, 27 + vaiven), en(30, 30 * s, 19 + 2 * vaiven)],
                 1.7 * e, 1.0, D, 0.9, n=50, anillos=8)
        ab = min(1, pose['boca'] / 30)
        for s in (-1, 1):                                 # tenazas
            tubo(L, [en(19, 12 * s, -8), en(27, (15 + 6 * ab) * s, -14), en(30, (11 + 8 * ab) * s, -21), en(31, (3 + 9 * ab) * s, -25)],
                 3.4 * e, 1.0, C, 0.5, n=30)


class Abismo(Criatura):
    """Leviatán: aletas de oro que ondulan, luces propias, farol en la frente y dientes de fosa."""
    colores = paleta('#050618', '#0c0e34 #181a54 #2a2a7c #4440a6 #6c64d0 #a49cf4 #e2deff',
                     '#4a2010 #86441a #c47a24 #f0b03c #ffd970 #fff6c0', '#0c3a5c #146a8e #24a4bc #5cdcdc #b0fff0 #ffffff',
                     '#1c1c52 #34347c #5a5ab0 #8c8ce0 #c4c4ff #f0f0ff',
                     r1='#7a4a50', r2='#e09a4c', e1='#38c8d8', e2='#a8fff0', e3='#f4ffff', luz='#ffe9a0', luz2='#ffffff',
                     b0='#0a0620', b1='#3a1058', b2='#8a2c8c', b3='#d868b4')
    rampa_mandibula, aj_mandibula = D, 0.3
    mandibula = (1.12, 1.06)
    ojo_en, ojos = (13, 15.5, 6), ((1, 7.6, 7.6), (-1, 4.8, 7.2))
    colmillos = ()

    def piel(self, cu, i, a, fase):
        aa = np.abs(a)
        rampa = np.where(aa > 1.85, D, A)
        aj = np.where((aa > 1.72) & (aa <= 1.85), -1.4, 0.0)
        c = (fase / 1.1) % 1
        raya = np.abs(aa - 0.55 - 0.16 * math.sin(c * TAU))
        aj = np.where(raya < 0.09, 1.7, aj)
        return rampa, aj

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-4, 0, 4), (21, 21, 15.5))
        d = g.une(d, g.elip(q, (17, 0, -3), (17, 15, 8.5)), 6)
        d = g.une(d, g.elip(q, (10, 15, 10), (10, 7, 4)), 3)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        aj[(np.abs(s - 6 - 0.12 * f) < 0.9) & (u > 2) & (f < 22)] = 1.8
        return rampa, aj

    def en_cuerpo(self, L, cu, pose):
        fase = pose['resp']
        for j, i in enumerate(cu.marcas(0.66, 30, 1930)): # aleta dorsal
            r = cu.r0[i]
            onda = 0 if i < 620 else math.sin(fase - j * 0.55)
            q = cu.piel(i, 0, 0.88)
            l = (5 + r * 0.72) * (1 + 0.16 * math.sin(j * 0.9))
            hoja(L, q, q + cu.D[i] * l + [0, -3, 2] + cu.T[i] * (onda * 2.2 - 0.55 * r), 2.2 + 0.26 * r, B, 0.4, 0.7)
        for i in cu.marcas(1.1, 200, 1950):               # fotóforos
            for s in (-1, 1):
                q = cu.piel(i, s * 1.12, 0.97)
                bola(L, q, 2.6, C, 0.6)
                bola(L, q + [0, 0, 1.6], 1.4, C, 3)
        q = cu.P[3]
        for ang, l in ((232, 17), (262, 19), (292, 15), (204, 12)):
            hoja(L, q, rayo(q, ang + 4 * math.sin(fase), l, 1), 3.8, B, 0.5, 1.2)

    def abrir(self, L, cu, pose, ejes):
        a, e = abanico(pose), pose['esc']
        for lado in (-1, 1):
            b = nuca(pose, lado * 12 * e, -1, -3)
            puntas = [rayo(b, (62 - k * 26) if lado > 0 else 118 + k * 26,
                           (13 + 26 * a) * (0.9, 1.0, 1.0, 0.88, 0.7)[k], -1) for k in range(5)]
            for k in range(4):
                m = (puntas[k] + puntas[k + 1]) / 2
                hoja(L, b + [0, 0, -2], b + (m - b) * 0.90 + [0, 0, -2], 5 + 5 * a, A, 0.3 - 0.3 * k, 1.5, False)
            for k in range(5):
                hoja(L, b, puntas[k], 1.8 + 0.8 * a, B, 0.7, 0.9, False)

    def adornos(self, L, pose, ejes, en):
        e = pose['esc']
        v = 2.5 * math.sin(pose['resp'] - 1.2)
        for f, l in ((-16, 9), (-10, 13), (-4, 13), (2, 9)):
            hoja(L, en(f, 0, 15), en(f - 9, 0, 17 + l * (1 + 0.3 * pose['corona'])), 3.8 * e, B, 0.5, 1.0)
        punta = en(37, 6 + v, 25 + v)
        tubo(L, [en(9, 0, 17), en(12, 0, 29), en(27, 3, 35 + v * 0.5), punta], 1.9 * e, 1.0, A, 1.6, n=50)
        r = (4.6 + 1.4 * pose['fuego']) * e
        bola(L, punta + [0, 3, 4], r, B, 0.6)
        bola(L, punta + [0, 3, 9], r * 0.66, tinta='luz')
        bola(L, punta + [-0.6, 2.4, 12], r * 0.34, tinta='luz2')
        for f, s, l in ((33, -6, 7), (34, -1, 5), (33, 4, 8), (29, 9, 6), (22, 13, 7), (14, 15, 5)):
            q = en(f, s, -8.5)
            hoja(L, q + [0, -1, 3], q + [0.5, l * e, 3], 1.7 * e, tinta='m1', nervio=False, forma=0.45)
        ab = math.radians(pose['boca'])                   # colmillos de abajo, por fuera del labio
        for f, s, l in ((33, -9, 9), (30, 11.5, 11)):
            fq, uq = f + 14, -9.0 + 7
            q = en(fq * math.cos(ab) + uq * math.sin(ab) - 14, s, -fq * math.sin(ab) + uq * math.cos(ab) - 7)
            hoja(L, q + [0, 1, 6], q + [0, -l * e, 6], 2.0 * e, tinta='m1', nervio=False, forma=0.45)


class Brote(Criatura):
    """Enredadera: tallo tierno con hojas y capullos; una flor por melena que se abre al amenazar."""
    colores = paleta('#10200e', '#1c3a1a #35601c #5f8c22 #94ba34 #c8e05a #ecf890 #ffffd0',
                     '#0e3a28 #17603a #259050 #4cc468 #92ec90 #d8ffc8', '#6a1c4c #a83268 #e05c90 #ff92b4 #ffc4d4 #fff0f2',
                     '#7a3c10 #b8701a #eaa82a #ffd650 #fff09a #ffffe0',
                     r1='#7a7a2c', r2='#e8c060', e1='#c8641c', e2='#ffb83c', e3='#fff09a')
    rampa_mandibula, aj_mandibula = A, 0.8
    mandibula = (0.90, 0.98)
    colmillo = 0.75

    def grosor(self, cu, i):
        nudo = max(0.0, 1 - abs((cu.fase[i] / 2.3) % 1 - 0.5) / 0.09)
        return 0.90 + 0.08 * nudo

    def piel(self, cu, i, a, fase):
        # fibras que suben en espiral por el tallo
        giro = (a / TAU * 5 + fase * 0.42) % 1
        nudo = abs((fase / 2.3) % 1 - 0.5)
        aj = np.where(giro < 0.16, -1.1, np.where((giro > 0.5) & (giro < 0.66), 0.8, 0.0))
        if nudo < 0.035:
            aj = aj - 1.6
        return (B if i < 60 else A), aj

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-3, 0, 3), (20, 21, 16))
        d = g.une(d, g.elip(q, (-2, 14, -5), (14, 10, 9)), 5)
        d = g.une(d, g.elip(q, (17, 0, -4), (14, 13, 8.5)), 5)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        rampa[:] = B
        aj[:] = 0.3
        nervio = (s < 0.9) | (np.abs((f + s * 1.1 + 40) % 11 - 5.5) < 0.6) & (s < 11)
        aj[nervio & (u > 4)] = 1.5
        mejilla = ((f - 14) / 4.5) ** 2 + ((u + 5) / 2.6) ** 2 < 1
        rampa[mejilla & (s > 9)] = C
        aj[mejilla & (s > 9)] = 0.6
        return rampa, aj

    def en_cuerpo(self, L, cu, pose):
        for j, i in enumerate(cu.marcas(1.15, 40, 1900)):
            r = cu.r0[i]
            s = 1 if j % 2 else -1
            q = cu.piel(i, 0.55 * s, 0.84)
            mece = 0 if i < 620 else math.sin(pose['resp'] - j) * 1.1
            if j % 5 == 2 and i > 420:                    # flor abierta en el tallo
                for k in range(5):
                    an = k / 5 * TAU + 0.5
                    hoja(L, q + [0, 0, 5], q + [math.cos(an) * 7.5, math.sin(an) * 7, 5.5], 3.3, C, 0.9, 1.25, False)
                bola(L, q + [0, 0, 8], 2.7, D, 0.8)
            else:
                d = cu.D[i] * 0.75 + cu.T[i] * (-0.75) + cu.B[i] * 0.5 * s
                l = 6 + r * 0.72
                hoja(L, q, q + d * l + [mece, -2, 3], 2.2 + r * 0.27, B, 0.7, 0.85)
        # zarcillo en la punta de la cola
        q = cu.P[0]
        tubo(L, [q + [np.cos(t) * (7 - t) * 0.8 - 4, 5 + np.sin(t) * (7 - t) * 0.8, 1] for t in np.linspace(0, 6.2, 9)], 1.5, 1.0, B, 1.2, n=70)

    def abrir(self, L, cu, pose, ejes):
        a, e = abanico(pose), pose['esc']
        c = np.array([pose['x'] - 5, pose['y'] + 1, 40.0])
        mece = 2.5 * math.sin(pose['resp'] - 1)
        for capa, (n, l, w, aj) in enumerate(((10, 31 + 7 * a, 7.5 + 2 * a, -0.6), (9, 25 + 6 * a, 7 + 1.5 * a, 0.7))):
            for k in range(n):
                ang = 360 / n * (k + 0.5 * capa) + mece * (1 if capa else -1)
                b = c + [0, 0, capa * 2]
                hoja(L, b, rayo(b, ang, l * e * (0.97 + 0.05 * (k % 2))), w * e, C, aj, 1.5, rampa2=C)
        for k in (0, 1, 2, 3):                            # sépalos bajo la flor
            b = c + [-2, 14, -4]
            hoja(L, b, rayo(b, 205 + k * 43, (31 + 8 * a) * e), 5.5, B, 0.2, 1.0)

    def adornos(self, L, pose, ejes, en):
        e, k = pose['esc'], 1 + 0.25 * pose['corona']
        v = 2 * math.sin(pose['resp'] - 1.4)
        tubo(L, [en(-2, 0, 17), en(-2, v * 0.5, 20), en(0, v, 22 * k)], 1.8 * e, 1.4, A, 0.8, n=16)
        q = en(0, v, 21 * k)
        hoja(L, q, en(4, 14 + v, 27 * k), 4.6 * e, B, 1.0, 0.9)
        hoja(L, q, en(4, -15 + v, 25 * k), 4.6 * e, B, 0.7, 0.9)


class Bronce(Criatura):
    """Autómata: vagones remachados con engranajes, ojos de lente y llave de cuerda en la cola."""
    colores = paleta('#160a14', '#3a1420 #6a2a26 #9c4a30 #cc7446 #eea26c #ffd0a0 #fff2dc',
                     '#0c2c34 #175048 #2a7e68 #54b490 #98e2b8 #e0ffe6', '#4a3018 #7e5622 #b88830 #e6bc4c #ffe28a #fffad8',
                     '#1c1c2c #34364a #565c70 #868ea0 #bcc6d0 #f0f6fa',
                     r1='#a05a30', r2='#ffb060', luz='#d8ff8a', luz2='#ffffff',
                     b0='#12101c', b1='#24263a', b2='#565c70', b3='#a8b2c0')
    rampa_mandibula, aj_mandibula = C, 0.2
    mandibula = (0.98, 1.0)
    colmillos = ((-7, 26), (-1.5, 27), (4, 27), (9.5, 25))
    colmillo = 0.5
    PASO = 1.62

    def grosor(self, cu, i):
        c = (cu.fase[i] / self.PASO) % 1
        if c < 0.13:
            return 0.70
        return 0.98 if 0.17 < c < 0.96 else 0.92

    def piel(self, cu, i, a, fase):
        aa = np.abs(a)
        c = (fase / self.PASO) % 1
        if c < 0.13:
            return D, np.full(a.shape, -0.8 if c < 0.065 else 0.4)
        aro = c < 0.27 or c > 0.86
        rampa = np.where(aa > 1.9, D, C if aro else A)
        aj = np.zeros_like(a)
        if abs(c - 0.28) < 0.02 or abs(c - 0.85) < 0.02:
            aj = aj - 1.7
        remache = (np.abs((a / 0.52) % 1 - 0.5) < 0.16) & (abs(c - 0.20) < 0.035 or abs(c - 0.92) < 0.035)
        aj = np.where(remache, 1.8, aj)
        return rampa, aj

    @staticmethod
    def caja(q, c, r, canto):
        d = np.abs(q - np.asarray(c, np.float32)) - (np.asarray(r, np.float32) - canto)
        return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - canto

    def craneo(self, p):
        q = espejo(p)
        d = self.caja(q, (-3, 0, 4), (18, 20, 14), 6)
        d = g.une(d, self.caja(q, (19, 0, -3), (14, 12.5, 7.5), 4), 2)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        aro = (np.abs(f + 9) < 3.4)
        rampa[aro] = C
        aj[np.abs(np.abs(f + 9) - 4) < 0.7] = -1.7
        labio = (u < g.linea_boca(f) + 3.6) & (f > 4)
        rampa[labio] = C
        aj[np.abs(u - g.linea_boca(f) - 4.2) < 0.6] = -1.5
        rem = ((np.abs((f + 1) % 7 - 3.5) < 1) & (np.abs(s - 5) < 1) & (u > 0) & (f > 8))
        aj[rem] = 1.8
        return rampa, aj

    @staticmethod
    def engranaje(L, p, r, giro, rampa=B, dientes=9, hueco=True, aplasta=1.0):
        v, X, Y = recorte(p[0] - r - 1, p[1] - r - 1, p[0] + r + 1, p[1] + r + 1)
        if v is None:
            return
        dx, dy = X - p[0], (Y - p[1]) / aplasta
        d, a = np.hypot(dx, dy), np.arctan2(dy, dx)
        diente = ((a / TAU * dientes + giro) % 1) < 0.54
        m = d < np.where(diente, r, r * 0.76)
        n = np.stack([-0.35 * np.ones_like(d), -0.35 * np.ones_like(d), 0.87 * np.ones_like(d)], 2)
        aj = np.where(d < r * 0.26, -3.0, np.where(d < r * 0.38, 1.2, np.where(np.abs(d - r * 0.60) < 0.8, -2.0, -0.7)))
        poner(L, v, m, np.full(d.shape, float(p[2])), n, rampa, aj if hueco else 0.3)

    def en_cuerpo(self, L, cu, pose):
        for j, i in enumerate(cu.marcas(self.PASO, 300, 1900, 0.43)):
            r = cu.r0[i]
            giro = 0 if i < 620 else (pose['reloj'] * (1 if j % 2 else -1))
            self.engranaje(L, cu.piel(i, 0.15, 0.98) + [0, 0, 3], r * 0.60, giro, B, 8, aplasta=0.92)
        q = cu.P[0] + [-1, 5, 2]                          # llave de cuerda: se ve girar
        k = math.cos(pose['reloj'] * TAU * 0.5)
        tubo(L, [cu.P[12], q], 2.2, 2.2, D, 0.6, n=10)
        for s in (-1, 1):
            w = max(0.35, abs(k))
            c = q + [s * 6.2 * w, 4.5, 1]
            for t in np.linspace(0, TAU, 26):
                bola(L, c + [math.cos(t) * 4.6 * w, math.sin(t) * 5.4, 0], 1.7, C, 0.7)

    def abrir(self, L, cu, pose, ejes):
        a, e = abanico(pose), pose['esc']
        for lado in (-1, 1):
            b = nuca(pose, lado * (6 + 21 * a) * e, 8 - 4 * a, -8)
            if a > 0.1:
                self.engranaje(L, b, (12 + 10 * a) * e, lado * pose['reloj'] + 0.2, C, 12)
                self.engranaje(L, b + [lado * 6 * a, 27 * a, -2], (7 + 7 * a) * e, -lado * pose['reloj'], B, 9)

    def adornos(self, L, pose, ejes, en):
        e = pose['esc']
        q = en(-6, 0, 19)
        self.engranaje(L, q + [0, (1.5 * pose['corona'] - 2) * e, -6], (15 + pose['corona']) * e, pose['reloj'], C, 11)
        for s in (-1, 1):                                 # tubos de escape
            p = en(-13, 13 * s, 14)
            tubo(L, [p, p + [2 * s, -10 * e, 0]], 3.2 * e, 3.2 * e, D, 0.4, n=16)
            bola(L, p + [2 * s, -11 * e, 1], 3.9 * e, D, 0.6)
            bola(L, p + [2 * s, -11.6 * e, 4], 2.3 * e, tinta='contorno')
        for s in (-1, 1):
            bola(L, en(2, 20.5 * s, -2), 5 * e, B, 0.4)
            bola(L, en(2, 23.5 * s, -2) + [0, 0, 3], 2.2 * e, C, 1.2)

    def pintar_ojos(self, L, pose, ejes, en):
        e, furia, cierre = pose['esc'], pose['fuego'], pose['parpado']
        X0, Y0 = np.meshgrid(np.arange(LADO) + 0.5, np.arange(LADO) + 0.5)
        for lado, rx, ry in ((1, 9.6, 9.6), (-1, 6.2, 8.6)):
            x, y, _ = en(15, 12.6 * lado, 5)
            x, y = round(x), round(y)
            d = np.hypot((X0 - x) / (rx * e), (Y0 - y) / (ry * e))
            T = L.tinta
            aro = d < 1
            T[aro] = np.where((X0 - x) + (Y0 - y) < 0, g.ID['c4'], g.ID['c2'])[aro]
            T[(d >= 1) & (d < 1 + 1.2 / (rx * e))] = g.ID['contorno']
            T[d < 0.76] = g.ID['contorno']
            tonos = ('o2', 'o3', 'luz') if furia < 0.5 else ('f1', 'f2', 'f3')
            for k, t in zip((0.64, 0.50, 0.30), tonos):
                T[d < k] = g.ID[t]
            brillo = np.hypot(X0 - x + 0.28 * rx * e, Y0 - y + 0.30 * ry * e) < 1.7 * e
            T[brillo] = g.ID['luz2']
            # obturador: baja como un párpado recto
            corte = (Y0 - y) / (ry * e) < -0.76 + 1.5 * cierre + furia * (0.36 + 0.4 * (X0 - x) * lado / (rx * e))
            tapa = (d < 0.76) & corte & (cierre + furia > 0)
            T[tapa] = g.ID['v3']
            T[tapa & ~g.desplaza(corte, 0, -1, True)] = g.ID['contorno']
            L.pieza[d < 1.15] = g.ADORNO


class Quetzal(Criatura):
    """Serpiente emplumada: escamas de pluma, pico de oro, penacho y dos plumas largas en la cola."""
    colores = paleta('#081826', '#0c2a48 #0f4c68 #12807e #22b49c #5ce0b8 #acfada #f0fff4',
                     '#4a0c34 #861a40 #c62e4c #f25c66 #ff9c94 #ffdcd0', '#7a3414 #b86a1c #eaa42c #ffd24e #fff098 #ffffe4',
                     '#4c6484 #8098b0 #b4c8d4 #dcecee #ffffff #ffffff',
                     r1='#7a6050', r2='#f0b060', e1='#e88a1c', e2='#ffd23c', e3='#fff8b0', m0='#ffd24e', m1='#fff098')
    rampa_mandibula, aj_mandibula = C, 0.3
    mandibula = (1.0, 0.70)
    ojo_en, ojos = (12, 12.6, 4.5), ((1, 7.8, 7.6), (-1, 5.0, 7.4))
    colmillos = ()

    def piel(self, cu, i, a, fase):
        aa = np.abs(a)
        # escamas de pluma: filas alternas en forma de U
        fila = a / 0.50
        impar = np.floor(fila) % 2
        c = (fase / 0.62 + 0.5 * impar) % 1
        lado = np.abs(fila % 1 - 0.5) * 2
        fondo = c + 0.45 * lado ** 2
        aj = np.where(fondo > 1.02, -1.3, np.where(fondo > 0.80, 1.2, 0.0))
        rampa = np.where(aa > 1.62, B, A)
        aj = np.where((aa > 1.5) & (aa <= 1.62), -1.6, aj)
        return rampa, aj

    def craneo(self, p):
        q = espejo(p)
        d = g.elip(q, (-4, 0, 4), (19, 19.5, 16))
        d = g.une(d, g.elip(q, (-5, 12, -5), (13, 9, 9)), 5)
        # pico: ancho en la base, fino y ganchudo en la punta
        pico = q.copy()
        pico[..., 2] = q[..., 2] + 0.012 * np.maximum(q[..., 0] - 14, 0) ** 2
        d = g.une(d, g.elip(pico, (17, 0, -2), (23, 9.5, 9)), 1.5)
        return cortar_boca(d, q)

    def piel_cabeza(self, p, n):
        rampa, aj = super().piel_cabeza(p, n)
        f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
        pico = f > 18 - 0.02 * u * u
        rampa[pico] = C
        aj[pico] = 0.3
        aj[(np.abs(f - 18 + 0.02 * u * u) < 0.9)] = -2
        aj[pico & (np.abs(f - 24) < 1.6) & (np.abs(u - 2) < 1.2)] = -3
        cara = (u < -1) & ~pico
        rampa[cara] = B
        aj[cara] = 0.2
        return rampa, aj

    def pluma(self, L, b, p, w, rampa, aj=0.5, punta=D, desde=0.74):
        hoja(L, b, p, w, rampa, aj, 1.35, True, punta, desde)

    def en_cuerpo(self, L, cu, pose):
        for j, i in enumerate(cu.marcas(1.3, 60, 1910)):
            r = cu.r0[i]
            q = cu.piel(i, 0, 0.86)
            m = 0 if i < 620 else math.sin(pose['resp'] - j * 0.8)
            for s in (0.15,):
                d = cu.D[i] * 0.72 - cu.T[i] * 1.05 + cu.B[i] * s
                self.pluma(L, q, q + d * (5 + r * 0.72) + [0, -1.5 + m, 3], 4.3, B if j % 3 == 0 else A, 0.7)
        q, v = cu.P[2], math.sin(pose['resp'] - 2) * 2.5   # las dos plumas de la cola
        for s, (dx, dy) in ((0, (-13, -23)), (1, (5, -27))):
            medio = q + [dx * 0.35 + 1, dy * 0.5, 2]
            fin = q + [dx + v, dy, 2 + s]
            tubo(L, [q, medio, fin], 1.6, 1.2, A, 1.0, n=30)
            self.pluma(L, medio + (fin - medio) * 0.1, fin + (fin - medio) * 0.35, 5, A if s else B, 0.7, D, 0.70)

    def abrir(self, L, cu, pose, ejes):
        a, e = abanico(pose), pose['esc']
        v = 1.5 * math.sin(pose['resp'] - 1)
        for capa, (l, w, ra) in enumerate(((21 + 26 * a, 4.6 + 1.6 * a, A), (15 + 20 * a, 4.2 + 1.3 * a, B))):
            for lado in (-1, 1):
                for k in range(6):
                    ang = (78 - k * 25) * (0.45 + 0.55 * a) - 46 * (1 - a) + v
                    b = nuca(pose, lado * 5, 6 + 2.4 * k, -7 + capa * 3)
                    self.pluma(L, b, rayo(b, ang if lado > 0 else 180 - ang, l * e * (1 - 0.045 * k)), w, ra, 0.4, D if capa == 0 else C, 0.76)

    def adornos(self, L, pose, ejes, en):
        e, k = pose['esc'], 1 + 0.22 * pose['corona']
        v = 1.5 * math.sin(pose['resp'] - 1.3)
        for j, (s, f, u, ra) in enumerate(((-15, -26, 25, A), (15, -28, 27, A), (-9, -22, 34, B), (10, -24, 35, B), (0, -18, 38, A))):
            self.pluma(L, en(-5, s * 0.45, 15), en(f * 0.8, s * 1.25 + v, (u - 1) * k - 5 * pose['capucha'] - 6 * max(0, e - 1.1) / 0.4), 4.4 * e, ra, 0.8, D, 0.72)
        for s in (-1, 1):
            for j in range(3):
                b = en(-3, 19 * s, 2 - 5 * j)
                self.pluma(L, b, en(-19, 27 * s, 0 - 8 * j), 3.4 * e, B, 0.6, C, 0.7)


GUARDIANAS = {'brasa': Brasa, 'escarcha': Escarcha, 'hueso': Hueso, 'amatista': Amatista,
              'abismo': Abismo, 'brote': Brote, 'bronce': Bronce, 'quetzal': Quetzal}


def poses():
    """Las mismas poses de la original, con un reloj (0..1) para lo que arde o gira."""
    lista = []
    for _nombre, (_fps, ps) in g.clips().items():
        lista += [dict(p, reloj=(k % 6) / 6) for k, p in enumerate(ps)]
    return lista


def renderizar(criatura, pose):
    """Pose -> matriz de índices de color de 160x160."""
    L = g.Lienzo()
    cu = Cuerpo(pose, criatura.grosor)
    pintar_cuerpo(L, cu, criatura)
    criatura.en_cuerpo(L, cu, pose)
    pintar_cabeza(L, cu, pose, criatura)
    return g.resolver(L, (RAMPA_C, RAMPA_D))


def generar(nombre, salida, cuales=None):
    criatura = GUARDIANAS[nombre]()
    lista = poses()
    hoja_ = np.zeros((-(-len(lista) // g.COLUMNAS) * LADO, g.COLUMNAS * LADO), np.uint8)
    for i, p in enumerate(lista):
        if cuales and i not in cuales:
            continue
        y, x = i // g.COLUMNAS * LADO, i % g.COLUMNAS * LADO
        hoja_[y:y + LADO, x:x + LADO] = renderizar(criatura, p)
    # paleta indexada: pesa la mitad que RGBA y el navegador la lee igual
    im = Image.fromarray(hoja_, 'P')
    t = tabla(criatura.colores)
    im.putpalette(t[:, :3].tobytes())
    im.info['transparency'] = 0
    im.save(os.path.join(salida, f'guardiana-{nombre}.png'), optimize=True, transparency=0)
    return nombre


def principal():
    aqui = os.path.dirname(os.path.abspath(__file__))
    salida = sys.argv[1] if len(sys.argv) > 1 else os.path.join(aqui, '..', 'src', 'assets', 'sprites')
    ids = [a for a in sys.argv[2:] if a in GUARDIANAS] or list(GUARDIANAS)
    cuales = {int(a) for a in sys.argv[2:] if a.isdigit()} or None    # solo para probar fotogramas sueltos
    os.makedirs(salida, exist_ok=True)
    with ProcessPoolExecutor() as grupo:
        for n in grupo.map(generar, ids, [salida] * len(ids), [cuales] * len(ids)):
            print('guardiana', n)


if __name__ == '__main__':
    principal()
