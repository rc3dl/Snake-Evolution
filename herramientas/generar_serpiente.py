#!/usr/bin/env python3
"""Generador de la serpiente guardiana de Snake Evolution (pixel art, determinista).

Uso:  python3 generar_serpiente.py [carpeta_de_salida]

Cómo se dibuja cada fotograma:
  1. Cuerpo: una espiral 3D de tres vueltas decrecientes, estampada como tubo de esferas sobre un
     búfer de profundidad. Cada píxel conoce su normal y su posición en la piel (largo y ángulo),
     así los rombos dorados y las placas del vientre siguen la curva sin ruido.
  2. Cabeza, mandíbula y capucha: volúmenes suaves (campos de distancia) vistos en tres cuartos.
  3. Encima, píxeles pintados a mano: ojos (rejillas ASCII), colmillos, corona y lengua.
  4. Todo se reduce a rampas fijas, se añaden sombras arrojadas y contorno selectivo, y se
     eliminan los píxeles sueltos. Alfa siempre 0 o 255.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

LADO = 160
COLUMNAS = 8

# ---------------------------------------------------------------------------
# Paleta fija (sombras hacia violeta, luces hacia amarillo-menta)
# ---------------------------------------------------------------------------
PALETA = {
    'contorno':  '#0d0a24',
    # esmeralda, de sombra a luz
    'v0': '#141a42', 'v1': '#123a56', 'v2': '#0f6060', 'v3': '#14905f',
    'v4': '#35c465', 'v5': '#8cec7c', 'v6': '#e2ffb8',
    # oro
    'o0': '#3d1a3e', 'o1': '#7c3338', 'o2': '#b9632b', 'o3': '#eb9f2e',
    'o4': '#ffd24a', 'o5': '#fff3a6',
    # reflejo cálido de los braseros sobre el verde
    'r1': '#7a6a3c', 'r2': '#d79a45',
    # boca
    'b0': '#2c0a2c', 'b1': '#6a1140', 'b2': '#b3264e', 'b3': '#ee5a66',
    # marfil
    'm0': '#a99cc0', 'm1': '#fffbe8',
    # ojo en calma y encendido
    'e1': '#ff8a1e', 'e2': '#ffc82e', 'e3': '#fff27a',
    'f1': '#d81e2c', 'f2': '#ff5a1f', 'f3': '#ffb52e',
}
NOMBRES = list(PALETA)
ID = {n: i + 1 for i, n in enumerate(NOMBRES)}          # 0 = transparente
TABLA = np.zeros((len(NOMBRES) + 1, 4), np.uint8)
for _n, _h in PALETA.items():
    TABLA[ID[_n]] = [int(_h[i:i + 2], 16) for i in (1, 3, 5)] + [255]

VERDE = np.array([ID[f'v{i}'] for i in range(7)])
ORO = np.array([ID[f'o{i}'] for i in range(6)])
ROJO = np.array([ID[f'b{i}'] for i in range(4)])

# Luz en espacio de vista: x derecha, y abajo, z hacia el espectador
LUZ = np.array([-0.46, -0.74, 0.49])
LUZ = LUZ / np.linalg.norm(LUZ)

# ---------------------------------------------------------------------------
# Lienzo con profundidad
# ---------------------------------------------------------------------------
VACIO, CUERPO, CABEZA, MANDIBULA, CAPUCHA, ADORNO = range(6)


class Lienzo:
    def __init__(self):
        self.z = np.full((LADO, LADO), -1e6, np.float32)
        self.n = np.zeros((LADO, LADO, 3), np.float32)
        self.rampa = np.zeros((LADO, LADO), np.int8)     # 0 verde, 1 oro, 2 boca
        self.ajuste = np.zeros((LADO, LADO), np.float32)  # suma al nivel de luz
        self.pieza = np.zeros((LADO, LADO), np.int8)
        self.u = np.zeros((LADO, LADO), np.float32)
        self.tinta = np.zeros((LADO, LADO), np.int16)    # color directo (pintado a mano)


def suave(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def catmull(puntos, n):
    """Curva Catmull-Rom centrípeta simple que pasa por todos los puntos."""
    p = np.asarray(puntos, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    tramos = len(p) - 3
    t = np.linspace(0, tramos - 1e-6, n)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2
                  + (3 * b - a - 3 * c + d) * f ** 3)


# ---------------------------------------------------------------------------
# Cuerpo: cola + espiral de tres vueltas + cuello
# ---------------------------------------------------------------------------
ELEV = math.radians(19)
SEN, COS = math.sin(ELEV), math.cos(ELEV)
CX, SUELO = 82.0, 139.0


def a_vista(p):
    """Mundo (x derecha, y arriba, z hacia el espectador) -> vista (px, py, profundidad)."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return np.stack([CX + x, SUELO - y * COS + z * SEN, z * COS + y * SEN], 1)


def dir_a_vista(d):
    return np.stack([d[:, 0], -d[:, 1] * COS + d[:, 2] * SEN, d[:, 2] * COS + d[:, 1] * SEN], 1)


def gira(p, hasta, eje, grados):
    """Gira en el plano x-y los puntos p[:hasta] alrededor de eje (sentido horario en pantalla)."""
    a = -math.radians(grados)
    d = p[:hasta] - eje
    p[:hasta, 0] = eje[0] + d[:, 0] * math.cos(a) - d[:, 1] * math.sin(a)
    p[:hasta, 1] = eje[1] + d[:, 0] * math.sin(a) + d[:, 1] * math.cos(a)


def curva_cuerpo(pose):
    """Devuelve centros en vista, radios y dirección dorsal en vista."""
    # --- espiral ---
    vueltas = 2.75                                       # acaba detrás: de ahí nace el cuello
    n = 1500
    g = np.linspace(0, 1, n)
    ang = math.pi + g * vueltas * 2 * math.pi            # empieza a la izquierda y pasa por delante
    R = 57.5 - 42.0 * g ** 0.95
    r = 15.5 - 5.0 * g
    # respiración: onda que sube por el cuerpo; la vuelta de abajo conserva el apoyo
    fase = pose['resp']
    libre = suave((g - 0.17) / 0.3)                       # 0 en el arco delantero que toca el suelo
    onda = np.sin(fase - g * 4.0)
    r = r * (1 + 0.075 * pose['amp'] * onda * libre)
    alto = 15.5 + 40.0 * np.clip((g - 0.06) / 0.94, 0, 1) ** 1.05 + pose['alza'] * libre
    alto = alto + 1.3 * pose['amp'] * np.sin(fase - 0.6) * suave((g - 0.17) / 0.5)
    alto = np.maximum(alto, r)
    esp = np.stack([R * np.cos(ang), alto, -R * np.sin(ang)], 1)
    fuera = np.stack([np.cos(ang), np.zeros(n), -np.sin(ang)], 1)
    w = suave((g - 0.72) / 0.2)[:, None]                  # al final la espalda mira hacia arriba
    dorso = fuera * (0.74 - 0.5 * w) + np.array([0, 0.70, 0]) + w * np.array([0, 0.3, 0])

    # --- cola: sale por la izquierda, se levanta y se enrosca ---
    cp = np.array([[-53, 71, -22], [-60, 74.5, -23], [-66.5, 70, -24], [-67, 60, -26], [-60, 49, -29],
                   [-50, 38, -33], [-40, 26, -37], [-38, 15.5, -36], [-49, 14.5, -24]], float)
    # la cola entera gira sobre su raíz y la punta, además, sobre su codo (llega siempre tarde)
    gira(cp, 3, cp[3], pose['punta'])
    gira(cp, 6, cp[6], pose['cola'])
    col = catmull(np.vstack([cp, esp[:1]]), 420)
    tc = np.linspace(0, 1, 420)
    rc = 2.0 + 13.5 * tc ** 1.1
    dc = np.tile([-0.55, 0.5, 0.65], (420, 1)) * (1 - tc[:, None]) + dorso[:1] * tc[:, None]

    # --- cuello: de la última vuelta a la nuca, en S ---
    base = esp[-1]
    hx, hy = pose['x'], pose['y']
    nx, ny = hx + pose['nuca'][0], hy + pose['nuca'][1]
    # pasar la nuca de vista a mundo con una profundidad z elegida
    zn = pose['nuca'][2]
    top = np.array([nx - CX, (SUELO + zn * SEN - ny) / COS, zn])
    h = suave(pose['capucha'] / 0.36)                     # recto antes de que asome la capucha
    # en reposo la S se abomba hacia la izquierda; con la capucha abierta el cuello sube recto
    m1 = np.array([base[0] - 19 + 17 * h + pose['curva'], base[1] + 5 + 3 * h, base[2] + 9])
    m2 = np.array([top[0] - 17 + 13 * h + pose['curva'], 0.5 * (base[1] + top[1]) + 5, 0.5 * (base[2] + top[2]) + 5])
    prev = esp[-100]
    cue = catmull(np.vstack([prev, base, m1, m2, top]), 560)[140:]
    k = len(cue)
    tk = np.linspace(0, 1, k)
    rk = 10.5 + 2.0 * np.sin(tk * math.pi) + 0.8 * pose['amp'] * np.sin(fase - 5.4 - tk * 1.2)
    atras = np.array([-0.55, 0.15, -0.82])
    w = suave(tk * 1.5)[:, None]
    dk = dorso[-1:] * (1 - w) + atras * w

    P = np.vstack([col[:-1], esp, cue[1:]])
    rad = np.concatenate([rc[:-1], r, rk[1:]])
    D = np.vstack([dc[:-1], dorso, dk[1:]])
    return a_vista(P), rad, dir_a_vista(D)


def pintar_cuerpo(L, pose):
    P, rad, D = curva_cuerpo(pose)
    T = np.gradient(P, axis=0)
    ds = np.linalg.norm(T, axis=1)
    T /= ds[:, None] + 1e-9
    D = D - T * (D * T).sum(1)[:, None]
    D /= np.linalg.norm(D, axis=1)[:, None] + 1e-9
    B = np.cross(T, D)
    fase = np.cumsum(ds / np.maximum(rad, 4.0))          # el dibujo encoge con el grosor
    # el dibujo está pegado a la piel: se mide desde el arranque de la espiral y con el cuerpo quieto,
    # así ni la cola ni la respiración hacen resbalar los rombos
    Pq, rq, _ = curva_cuerpo(dict(pose, amp=0.0, alza=0.0))
    dq = np.linalg.norm(np.gradient(Pq, axis=0), axis=1) / np.maximum(rq, 4.0)
    quieta = np.cumsum(dq[420:1918])
    fase -= fase[419]
    fase[1918:] += quieta[-1] - fase[1917]
    fase[420:1918] = quieta
    total = len(P)
    g = np.clip((np.arange(total) - 419) / 1500, 0, 1)
    # en la vuelta de abajo la tripa asoma un poco: dibuja la línea de contacto con el suelo
    tripa = 1.95 - 0.62 * (g > 0) * (1 - suave((g - 0.3) / 0.1))
    cuello = np.clip((np.arange(total) - 1919) / 150, 0, 1)
    apoyo = 0.80 + 0.20 * suave((g - 0.2) / 0.2)
    for i in range(0, total):
        x, y, z = P[i]
        r = rad[i]
        x0, x1 = max(0, int(x - r)), min(LADO, int(x + r) + 2)
        y0, y1 = max(0, int(y - r)), min(LADO, int(y + r) + 2)
        if x0 >= x1 or y0 >= y1:
            continue
        gx = (np.arange(x0, x1) + 0.5 - x) / r
        gy = (np.arange(y0, y1) + 0.5 - y) / r
        dx, dy = np.meshgrid(gx, gy)
        if apoyo[i] < 1:                                  # el peso aplasta el vientre contra el suelo
            dy = np.where(dy > 0, dy / apoyo[i], dy)
        q = 1 - dx * dx - dy * dy
        nz = np.sqrt(np.maximum(q, 0))
        zz = z + r * nz
        vent = (slice(y0, y1), slice(x0, x1))
        m = (q > 0) & (zz > L.z[vent])
        if not m.any():
            continue
        N = np.stack([dx, dy, nz], 2)
        a = np.arctan2(N @ B[i], N @ D[i])
        L.z[vent][m] = zz[m]
        L.n[vent][m] = N[m]
        L.pieza[vent][m] = CUERPO
        L.u[vent][m] = i / total
        # dibujo de la piel
        aa = np.abs(a)
        ciclo = (fase[i] / PERIODO) % 1.0
        dist = abs(ciclo - 0.5) * 2                       # 0 en el centro del rombo
        rombo = dist + aa / 0.92
        rampa = np.zeros(a.shape, np.int8)
        aj = np.zeros(a.shape, np.float32)
        rampa[rombo < 0.80] = 1
        aj[(rombo >= 0.80) & (rombo < 0.98)] = -1.6      # filete oscuro alrededor del rombo
        vientre = aa > tripa[i]
        rampa[vientre] = 1
        placa = (fase[i] / 0.62) % 1.0
        aj[vientre] = -1.5 if placa < 0.17 else 0.0
        aj[(aa > tripa[i] - 0.12) & ~vientre & (tripa[i] < 1.9)] = -1.6   # filete sobre la tripa
        if tripa[i] < 1.9:
            aj[vientre] += 1.0
        aj += 0.9 * cuello[i]                             # el cuello recibe más luz: lleva al foco
        if i < 95:                                        # punta de la cola dorada
            rampa[:] = 1
            aj[:] = 0
        elif i < 108:
            aj[:] = -2
        L.rampa[vent][m] = rampa[m]
        L.ajuste[vent][m] = aj[m]


PERIODO = 1.55


# ---------------------------------------------------------------------------
# Cabeza: volúmenes suaves en coordenadas propias (f = hocico, s = lado, u = arriba)
# ---------------------------------------------------------------------------
def elip(p, c, r):
    q = (p - np.asarray(c, np.float32)) / np.asarray(r, np.float32)
    k0 = np.sqrt((q * q).sum(-1))
    k1 = np.sqrt(((q / np.asarray(r, np.float32)) ** 2).sum(-1))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def une(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def interseca(a, b, k):
    return -une(-a, -b, k)


def linea_boca(f):
    """Altura de la boca según la distancia al hocico: la comisura sube (sonrisa)."""
    return -8.5 - 1.6 * suave((f - 4) / 10) + 8.0 * suave((7 - f) / 19)


def sdf_craneo(p):
    ps = p.copy()
    ps[..., 1] = np.abs(ps[..., 1])
    d = elip(ps, (-3, 0, 4), (20, 23, 16.5))
    d = une(d, elip(ps, (-4, 16, -4), (15, 11, 10)), 5)      # carrillos
    d = une(d, elip(ps, (20, 0, -3.5), (15, 13, 9)), 4.5)    # hocico
    # arco de la ceja: baja hacia el hocico para dar mirada decidida
    q = ps - np.array([13, 13, 10.5], np.float32)
    q = np.stack([q[..., 0], q[..., 1] * 0.94 + q[..., 2] * 0.34, q[..., 2] * 0.94 - q[..., 1] * 0.34], -1)
    d = une(d, elip(q, (0, 0, 0), (8, 9, 3.4)), 3)
    # corte inferior: línea de la boca, con la comisura hacia arriba
    corte = linea_boca(ps[..., 0]) - ps[..., 2]
    return interseca(d, corte, 1.2)


def sdf_mandibula(p, ab):
    """La mandíbula gira alrededor de la bisagra (atrás) un ángulo ab."""
    bis = np.array([-14, 0, -7], np.float32)
    c, s = math.cos(ab), math.sin(ab)
    q = p - bis
    f = q[..., 0] * c - q[..., 2] * s
    u = q[..., 0] * s + q[..., 2] * c
    q = np.stack([f, np.abs(q[..., 1]), u], -1) + bis
    d = elip(q, (9, 0, -9), (24, 14.5, 9.5))
    d = une(d, elip(q, (-5, 14, -7), (13, 10, 9.5)), 5)
    techo = q[..., 2] - linea_boca(q[..., 0]) + 0.4
    return interseca(d, techo, 1.0), q


def base_cabeza(pose):
    """Ejes de la cabeza (f, s, u) expresados en vista."""
    y, c, r = (math.radians(pose[k]) for k in ('giro', 'cabeceo', 'ladeo'))
    f = np.array([math.sin(y), 0, math.cos(y)])
    s = np.array([-math.cos(y), 0, math.sin(y)])       # lado cercano = izquierda de la pantalla
    u = np.array([0, -1.0, 0])
    f, u = f * math.cos(c) + u * math.sin(c), u * math.cos(c) - f * math.sin(c)
    R = np.array([[math.cos(r), -math.sin(r), 0], [math.sin(r), math.cos(r), 0], [0, 0, 1]])
    return R @ f, R @ s, R @ u


def marchar(sdf, L, pose, ejes, caja, z0=60.0, z1=-45.0):
    """Trazado ortográfico; devuelve máscara, puntos locales, normales en vista y profundidad."""
    x0, y0, x1, y1 = caja
    esc = pose['esc']
    gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    M = np.stack(ejes, 0).astype(np.float32)             # vista -> local
    ox, oy = (gx - pose['x']) / esc, (gy - pose['y']) / esc
    z = np.full(gx.shape, z0, np.float32)

    def loc(zz):
        v = np.stack([ox, oy, zz], -1).astype(np.float32)
        return v @ M.T
    vivo = np.ones(gx.shape, bool)
    for _ in range(46):
        d = sdf(loc(z))
        z = np.where(vivo, z - d * 0.85, z)
        vivo &= (d > 0.04) & (z > z1)
        if not vivo.any():
            break
    d = sdf(loc(z))
    m = (d < 0.35) & (z > z1)
    p = loc(z)
    e = 0.6
    g = np.stack([sdf(p + np.eye(3, dtype=np.float32)[i] * e) - sdf(p - np.eye(3, dtype=np.float32)[i] * e)
                  for i in range(3)], -1)
    g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9
    return m, p, g @ M, z * esc + pose['zc']


def volcar(L, caja, m, z, n, rampa, aj, pieza):
    x0, y0, x1, y1 = caja
    v = (slice(y0, y1), slice(x0, x1))
    m = m & (z > L.z[v])
    L.z[v][m] = z[m]
    L.n[v][m] = n[m]
    L.rampa[v][m] = rampa[m]
    L.ajuste[v][m] = aj[m]
    L.pieza[v][m] = pieza
    L.tinta[v][m] = 0
    return m


def pintar_cabeza(L, pose):
    ejes = base_cabeza(pose)
    h = 46 * pose['esc']
    caja = (max(0, int(pose['x'] - h)), max(0, int(pose['y'] - h)),
            min(LADO, int(pose['x'] + h)), min(LADO, int(pose['y'] + h)))

    # capucha (detrás)
    pintar_capucha(L, pose)

    # mandíbula inferior
    ab = math.radians(pose['boca'])
    m, p, n, z = marchar(lambda q: sdf_mandibula(q, ab)[0], L, pose, ejes, caja)
    q = sdf_mandibula(p, ab)[1]
    dentro = (q[..., 2] > linea_boca(q[..., 0]) - 1.2) & (pose['boca'] > 2) & (elip(q, (7, 0, -9), (23, 13.5, 20)) < 0)
    rampa = np.where(dentro, 2, 1).astype(np.int8)
    lengua = dentro & (np.abs(q[..., 1]) < 7.5) & (q[..., 0] < 24)
    aj = np.where(dentro, np.where(lengua, 1.7, -0.6), 1.0)
    aj = np.where(lengua & (np.abs(q[..., 1]) < 0.9) & (q[..., 0] < 19), 0.0, aj)
    aj = np.where(dentro & (q[..., 0] < 3), aj - 1.8, aj)
    volcar(L, caja, m, z, n, rampa, aj, MANDIBULA)

    # garganta: fondo oscuro que une las dos mandíbulas
    if pose['boca'] > 4:
        a2 = ab * 0.5

        def garganta(q):
            c, s = math.cos(a2), math.sin(a2)
            f = (q[..., 0] + 14) * c - (q[..., 2] + 7) * s
            u = (q[..., 0] + 14) * s + (q[..., 2] + 7) * c
            return elip(np.stack([f, q[..., 1], u], -1), (6, 0, 0), (12, 14.5, 3 + 22 * math.sin(a2)))
        m, p, n, z = marchar(garganta, L, pose, ejes, caja)
        volcar(L, caja, m, z - 1, n, np.full(m.shape, 2, np.int8), np.full(m.shape, -9.0), MANDIBULA)

    # cráneo
    m, p, n, z = marchar(sdf_craneo, L, pose, ejes, caja)
    f, s, u = p[..., 0], np.abs(p[..., 1]), p[..., 2]
    rampa = np.zeros(m.shape, np.int8)
    aj = np.zeros(m.shape, np.float32)
    # paladar
    bajo = (n @ ejes[2].astype(np.float32)) < -0.75
    pal = bajo & (u < -4) & (elip(p, (4, 0, -9), (25, 16, 12)) < 0)
    rampa[pal] = 2
    aj[pal] = -0.5
    volcar(L, caja, m, z, n, rampa, aj, CABEZA)
    pintar_corona(L, pose, ejes)
    pintar_rombo(L, pose, ejes)
    pintar_colmillos(L, pose, ejes, ab)
    pintar_ojos(L, pose, ejes)
    pintar_lengua(L, pose, ejes, ab)


def proyectar(pose, ejes, p):
    f, s, u = ejes
    v = f * p[0] + s * p[1] + u * p[2]
    return pose['x'] + v[0] * pose['esc'], pose['y'] + v[1] * pose['esc'], pose['zc'] + v[2] * pose['esc']


# ---------------------------------------------------------------------------
# Capucha
# ---------------------------------------------------------------------------
def pintar_capucha(L, pose):
    """Cobra: el cuello se aplana y se abre. Va delante del cuello y detrás de la cabeza."""
    a = pose['capucha']
    if a < 0.36:
        return
    gx, gy = np.meshgrid(np.arange(LADO) + 0.5, np.arange(LADO) + 0.5)
    y0, y1 = pose['y'] - 12, 100.0
    v = np.clip((gy - y0) / (y1 - y0), 0, 1)              # 0 nuca, 1 base
    cx = (pose['x'] - 1) * (1 - v) + (CX - 1) * v - 2 * np.sin(v * math.pi)
    perfil = np.sin(np.clip(v * 1.18, 0, 1) ** 0.72 * math.pi) ** 0.8
    ancho = 10.5 + (33.0 * a) * perfil
    d = np.abs(gx - cx)
    t = (gx - cx) / ancho
    m = (np.abs(t) < 1) & (gy > y0) & (gy < y1)
    nx = t * 0.62 - 0.12
    ny = np.full(t.shape, 0.02) + (v - 0.4) * 0.5
    nz = np.sqrt(np.maximum(1 - nx ** 2 - ny ** 2, 0.05))
    n = np.stack([nx, ny, nz], -1)
    z = 38 + 6 * (1 - v) - 5 * np.abs(t)
    rampa = np.zeros(m.shape, np.int8)
    aj = np.full(m.shape, -1.0, np.float32)
    centro = d < 9.5
    rampa[centro] = 1
    placa = ((gy - pose['y']) + 0.035 * d ** 2) % 6
    aj[centro] = np.where(placa[centro] < 1.0, -1.7, 0.1)
    aj[(d >= 9.5) & (d < 11)] = -3
    borde = ancho - d < 3.2
    aj[borde & ~centro] = 0.7
    # rombo grande en cada ala, como dos ojos falsos
    cy = pose['y'] + 12
    ox = 10.5 + 20.0 * a
    rb = np.abs(d - ox) / (7.0 * a + .01) + np.abs(gy - cy) / (11.5 * a + .01)
    ala = ~centro & ~borde
    rampa[(rb < 1) & ala] = 1
    aj[(rb < 1) & ala] = 0.2
    aj[(rb < 0.42) & ala] = -3
    aj[(rb >= 1) & (rb < 1.2) & ala] = -2.2
    volcar(L, (0, 0, LADO, LADO), m, z, n, rampa, aj, CAPUCHA)


# ---------------------------------------------------------------------------
# Detalles pintados: polígonos duros y rejillas ASCII
# ---------------------------------------------------------------------------
def poligono(L, pts, color, z=None, pieza=ADORNO):
    pts = np.asarray(pts, float)
    x0, y0 = np.maximum(np.floor(pts.min(0)).astype(int), 0)
    x1, y1 = np.minimum(np.ceil(pts.max(0)).astype(int) + 1, LADO)
    if x0 >= x1 or y0 >= y1:
        return
    gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    dentro = np.zeros(gx.shape, bool)
    j = len(pts) - 1
    for i in range(len(pts)):
        (xi, yi), (xj, yj) = pts[i], pts[j]
        if yi != yj:
            dentro ^= ((yi > gy) != (yj > gy)) & (gx < (xj - xi) * (gy - yi) / (yj - yi) + xi)
        j = i
    v = (slice(y0, y1), slice(x0, x1))
    if z is not None:
        dentro &= z > L.z[v]
        L.z[v][dentro] = z
    L.tinta[v][dentro] = ID[color]
    L.pieza[v][dentro] = pieza


def pintar_corona(L, pose, ejes):
    """Corona de cinco puntas doradas sobre la coronilla, con facetas de luz y sombra."""
    a = pose['corona']
    puntas = [(-6, -15, 13.5, 6, 4.8), (-6, 15, 13.5, 6, 4.8), (-5, -8.0, 17.5, 9.5, 5.2), (-5, 8.0, 17.5, 9.5, 5.2),
              (-3, 0, 19, 13, 5.6)]
    for f, s, u, largo, medio in puntas:
        largo = largo * (1 + 0.35 * a)
        b1 = proyectar(pose, ejes, (f, s - medio, u - 1.5 - abs(s) * 0.12))
        b2 = proyectar(pose, ejes, (f, s + medio, u - 1.5 - abs(s) * 0.12))
        bc = proyectar(pose, ejes, (f + 2, s, u - 3.5))
        pt = proyectar(pose, ejes, (f - 4 + 3 * a, s * 1.22, u + largo))
        z = bc[2] + 1
        if b1[0] > b2[0]:
            b1, b2 = b2, b1
        c1 = ((b1[0] * 1.15 + pt[0] * 0.85) / 2 - 1.6, (b1[1] + pt[1]) / 2)
        c2 = ((b2[0] * 1.15 + pt[0] * 0.85) / 2 + 1.6, (b2[1] + pt[1]) / 2)
        poligono(L, [b1[:2], c1, pt[:2], bc[:2]], 'o4', z)
        poligono(L, [bc[:2], pt[:2], c2, b2[:2]], 'o2', z)


def pintar_rombo(L, pose, ejes):
    """Joya en rombo de la frente, tallada en cuatro facetas."""
    x, y, _ = proyectar(pose, ejes, (13, 0, 14))
    x, y = round(x) + 0.5, round(y) + 0.5
    e = pose['esc']
    a, b, c = 5.2 * e, 7.0 * e, 8.4 * e                    # semiancho, alto arriba, alto abajo
    poligono(L, [(x - a - 1.6, y), (x, y - b - 1.6), (x + a + 1.6, y), (x, y + c + 1.6)], 'v1')
    poligono(L, [(x - a, y), (x, y - b), (x, y)], 'o5')
    poligono(L, [(x, y - b), (x + a, y), (x, y)], 'o4')
    poligono(L, [(x - a, y), (x, y), (x, y + c)], 'o4')
    poligono(L, [(x, y), (x + a, y), (x, y + c)], 'o3')


def pintar_colmillos(L, pose, ejes, ab):
    k = pose['colmillo']
    for s, f in ((-6.8, 26), (8.5, 25)):
        a = proyectar(pose, ejes, (f, s - 2.3, -8.5))
        b = proyectar(pose, ejes, (f, s + 2.3, -8.5))
        c = proyectar(pose, ejes, (f - 1, s, -8.5 - 8 * k))
        if a[0] > b[0]:
            a, b = b, a
        mx = ((a[0] + b[0]) / 2 + 0.6, (a[1] + b[1]) / 2)
        z = max(a[2], b[2]) + 3
        poligono(L, [a[:2], c[:2], mx], 'm1', z)
        poligono(L, [mx, c[:2], b[:2]], 'm0', z)


def pintar_lengua(L, pose, ejes, ab):
    """Lengua bífida: sale por encima de la mandíbula, ondea y se abre en dos puntas."""
    e = pose['lengua']
    if e <= 0.02:
        return
    # punto de salida, solidario con la mandíbula girada
    c, s = math.cos(ab), math.sin(ab)
    f, u = 26 + 14, -10 + 7
    x0, y0, _ = proyectar(pose, ejes, (f * c + u * s - 14, 0, -f * s + u * c - 7))
    largo = 36 * e * pose['esc']
    n = 70
    trazos = [[], []]
    for i in range(n):
        t = i / (n - 1)
        x = x0 - 7 + largo * t
        y = y0 - 8 + 8 * min(1, 3 * t) + 4 * t * e + 4.5 * t * math.sin(pose['onda'] + 3.6 * t)
        if t < 0.66:
            trazos[0].append((x, y, 4 if t < 0.3 else 3))
        else:
            k = (t - 0.66) / 0.34
            trazos[0].append((x, y - 7 * k ** 0.8 * e, 2 if k < 0.6 else 1))
            trazos[1].append((x - 2 * k, y + 1 + 6 * k ** 0.8 * e, 2 if k < 0.6 else 1))
    capa = np.zeros((LADO, LADO), np.int16)
    for pts in trazos[::-1]:
        for x, y, g in pts:
            xi, yi = int(round(x)), int(round(y))
            if 1 <= xi < LADO - 4 and 1 <= yi < LADO - 4:
                capa[yi:yi + g, xi:xi + min(g, 2)] = ID['b2']
                capa[yi, xi:xi + min(g, 2)] = ID['b3']
    hay = capa > 0
    borde = np.zeros_like(hay)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        borde |= desplaza(hay, dx, dy, False)
    borde[:, :int(x0)] = False                            # dentro de la boca nace sin filete
    borde &= ~hay & (L.pieza > 0)                         # sobre el cuerpo lleva su propio filete
    L.tinta[borde] = ID['b0']
    L.tinta[hay] = capa[hay]
    L.pieza[hay] = ADORNO


def pintar_ojo(L, x, y, rx, ry, dentro, pose):
    """Ojo de párpado recto y pupila vertical. dentro = +1 si el hocico queda a su derecha."""
    furia, cierre = pose['fuego'], pose['parpado']
    x, y = round(x), round(y)
    gx, gy = np.meshgrid(np.arange(LADO) + 0.5, np.arange(LADO) + 0.5)
    X, Y = (gx - x) / rx * dentro, (gy - y) / ry
    forma = np.abs(X) ** 2.2 + np.abs(Y) ** 2.2 < 1
    ceja = (-0.62 + 0.16 * X) * (1 - furia) + (-0.22 + 0.58 * X) * furia
    corte = ceja * (1 - cierre) + (0.62 - 0.3 * X * X) * cierre
    if cierre > 0.8:
        corte = np.full_like(corte, 2.0)                  # cerrado del todo: solo queda la línea de pestañas
    abierto = forma & (Y > corte)
    parpado = forma & ~abierto
    borde = np.zeros_like(forma)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        borde |= desplaza(abierto, dx, dy, False)
    borde |= desplaza(abierto, 0, -2, False) | desplaza(abierto, 1, -1, False) | desplaza(abierto, -1, -1, False)
    borde &= ~abierto
    nom = ('f1', 'f2', 'e3') if furia > 0.5 else ('e1', 'e2', 'e3')
    T = L.tinta
    T[parpado] = np.where(Y[parpado] < np.minimum(corte, 0.62)[parpado] - 0.55, ID['v4'], ID['v3'])
    if cierre > 0.8:
        arco = 0.62 - 0.45 * X * X
        borde = (np.abs(X) < 1.08) & (np.abs(Y - arco) < 1.05 / ry)
    T[borde] = ID['contorno']
    sombra = Y - corte
    T[abierto] = ID[nom[1]]
    T[abierto & (sombra < 1.6 / ry)] = ID[nom[0]]
    T[abierto & (Y > 0.18)] = ID[nom[2]]
    ancho = 0.34 * (1 - furia) + 0.17 * furia
    px = 0.10
    pupila = np.abs(X - px) < np.maximum(ancho * np.sqrt(np.maximum(1 - (Y / 0.98) ** 2, 0)), 0.6 / rx)
    T[abierto & pupila] = ID['contorno']
    # brillo: bloque de 2x2 arriba a la izquierda y un reflejo menudo abajo a la derecha
    if cierre < 0.4:
        bx, by = x - round(0.42 * rx), y - round(0.28 * ry) + round(2 * furia)
        t = 3 if rx > 7 and furia < 0.5 else 2
        if furia < 0.5 or rx > 6:
            T[by:by + t, bx:bx + t][abierto[by:by + t, bx:bx + t]] = ID['m1']
    L.pieza[abierto | borde | parpado] = ADORNO


def pintar_ojos(L, pose, ejes):
    e = pose['esc']
    for lado, rx, ry in ((1, 8.2, 8.2), (-1, 5.4, 7.8)):
        x, y, _ = proyectar(pose, ejes, (15, 13.2 * lado, 2.5))
        pintar_ojo(L, x, y, rx * e, ry * e, lado, pose)
    # orificios nasales
    for lado in (1, -1):
        x, y, z = proyectar(pose, ejes, (32, 6 * lado, 0))
        x, y = round(x), round(y)
        if (L.pieza[y - 1:y + 3, x - 1:x + 3] == CABEZA).all():
            L.tinta[y, x:x + 2] = ID['v0']
            L.tinta[y + 1, x + (lado < 0)] = ID['v0']


# ---------------------------------------------------------------------------
# Resolución: luz -> rampas, sombras arrojadas, contornos y limpieza
# ---------------------------------------------------------------------------
def desplaza(a, dx, dy, relleno):
    b = np.full_like(a, relleno)
    h, w = a.shape[:2]
    b[max(0, dy):min(h, h + dy), max(0, dx):min(w, w + dx)] = \
        a[max(0, -dy):min(h, h - dy), max(0, -dx):min(w, w - dx)]
    return b


def suavizar(a, L):
    """Media 3x3 solo entre píxeles de la misma superficie: bordes de tono limpios."""
    suma, peso = a.copy(), np.ones_like(a)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if dx or dy:
                ok = (np.abs(desplaza(L.z, dx, dy, -1e6) - L.z) < 3) & (desplaza(L.pieza, dx, dy, 0) == L.pieza)
                suma += np.where(ok, desplaza(a, dx, dy, 0), 0)
                peso += ok
    return suma / peso


def resolver(L, extra=()):
    """extra: rampas de color adicionales (índices 3, 4…) que usan las otras guardianas."""
    lleno = L.pieza > 0
    luz = (L.n * LUZ).sum(-1)
    # sombra arrojada: algo claramente más cercano hacia la luz
    sombra = np.zeros(lleno.shape, bool)
    for k in range(1, 8):
        zz = desplaza(L.z, round(k * 0.5), k, -1e6)
        sombra |= (zz > L.z + 5 + k * 0.8)
    luz = suavizar(luz, L)
    nivel = 2.35 + luz * 2.75 + L.ajuste + np.isin(L.pieza, (CABEZA, MANDIBULA)) * 0.35
    cuerpo = L.pieza == CUERPO
    filas = np.arange(LADO)[:, None]
    nivel -= np.where(cuerpo, 0.8 * suave((filas - 80) / 60), 0)  # las vueltas bajas ceden luz a la cabeza
    # sombra de contacto entre vueltas: un píxel del cuerpo justo debajo de otra vuelta
    junta = np.zeros(lleno.shape, bool)
    for k in range(1, 5):
        otro = desplaza(L.u, k // 2, k, -9.0)
        roce = cuerpo & (desplaza(L.pieza, k // 2, k, 0) == CUERPO) & (otro - L.u > 0.07)
        sombra |= roce
        if k == 1:
            junta = roce
    nivel = np.where(sombra, nivel - 1.7, nivel)
    lv = np.clip(np.floor(nivel), np.where(cuerpo & (L.ajuste > -1), 1, 0), 6).astype(int)
    lo = np.clip(np.floor(nivel + 0.25), 0, 5).astype(int)
    lb = np.clip(np.floor(nivel * 0.6), 0, 3).astype(int)
    img = np.where(L.rampa == 0, VERDE[lv], np.where(L.rampa == 1, ORO[lo], ROJO[lb]))
    for k, tonos in enumerate(extra):
        img = np.where(L.rampa == 3 + k, tonos[lo], img)
    # reflejo cálido de brasero en el borde derecho
    calido = cuerpo & (L.n[..., 0] > 0.92) & (L.n[..., 1] > -0.35) & (L.n[..., 1] < 0.55) & (L.rampa == 0) & ~sombra
    img = np.where(calido, ID['r2'], img)
    img = np.where(lleno, img, 0)
    img = limpiar(img)
    img = np.where(L.tinta > 0, L.tinta, img)
    # líneas interiores: el lado lejano de un salto de profundidad se oscurece
    linea = junta & (L.tinta == 0)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        zz = desplaza(L.z, dx, dy, -1e6)
        linea |= (lleno & (zz > L.z + 4.5) & (L.tinta == 0)
                  & ~((L.pieza == CABEZA) & (desplaza(L.pieza, dx, dy, 0) == CABEZA)))
    a, b = L.pieza == CABEZA, L.pieza == MANDIBULA
    linea |= b & (desplaza(a, 0, 1, False) | desplaza(a, 1, 0, False) | desplaza(a, -1, 0, False)) & (L.tinta == 0)
    img = np.where(linea, ID['contorno'], img)
    # contorno exterior de 1 px
    fuera = np.zeros(lleno.shape, bool)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        fuera |= desplaza(lleno, dx, dy, False)
    img = np.where(fuera & ~lleno, ID['contorno'], img)
    return img


def limpiar(img, pasadas=2):
    """Absorbe píxeles sueltos: si ningún vecino directo comparte color, toma el más repetido."""
    for _ in range(pasadas):
        vec = np.stack([desplaza(img, dx, dy, 0) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))])
        solo = (img > 0) & ((vec == img).sum(0) == 0) & ((vec > 0).sum(0) >= 3)
        cuenta = np.stack([(vec == v).sum(0) + (v > 0) * 0.1 for v in vec])
        mejor = np.take_along_axis(vec, cuenta.argmax(0)[None], 0)[0]
        img = np.where(solo & (mejor > 0), mejor, img)
    return img


# ---------------------------------------------------------------------------
# Poses y clips
# ---------------------------------------------------------------------------
REPOSO = dict(x=94.0, y=45.0, zc=62.0, esc=1.08, giro=28.0, cabeceo=-9.0, ladeo=0.0, boca=0.0,
              colmillo=1.0, corona=0.0, capucha=0.0, nuca=(-8.0, 6.0, 10.0), curva=0.0,
              cola=0.0, punta=0.0, resp=0.0, amp=1.0, alza=0.0, lengua=0.0, onda=0.0, parpado=0.0, fuego=0.0)


def en_idle(i):
    """Respiración: seno puro de 6 pasos. El pecho abre, el cuello sigue y la cola llega la última."""
    f = 2 * math.pi * i / 6
    return dict(REPOSO, resp=f, y=REPOSO['y'] - 1.4 * math.sin(f - 1.0), x=REPOSO['x'] + 0.7 * math.sin(f - 1.6),
                curva=-1.3 * math.sin(f - 0.8), cola=4 * math.sin(f - 1.6), punta=9 * math.sin(f - 2.6))


INICIO = en_idle(0)                                       # pose a la que vuelven todos los clips
AMENAZA = dict(INICIO, x=89.0, y=42.5, giro=22.0, curva=0.0, capucha=1.0, corona=1.0, fuego=1.0, boca=10.0,
               cola=8.0, punta=-14.0, alza=1.5)
EMBESTIDA = dict(AMENAZA, x=103.0, y=65.0, zc=84.0, esc=1.42, giro=25.0, cabeceo=-12.0, capucha=0.55, boca=44.0,
                 cola=12.0, punta=10.0, alza=-1.0, colmillo=1.15)


def mezcla(a, b, t, **extra):
    """Interpola dos poses; t < 0 anticipa y t > 1 se pasa de largo. 'extra' fija valores sueltos."""
    p = {}
    for k in a:
        if isinstance(a[k], tuple):
            p[k] = tuple(u + (v - u) * t for u, v in zip(a[k], b[k]))
        else:
            p[k] = a[k] + (b[k] - a[k]) * t
    for k in ('capucha', 'corona', 'fuego', 'parpado', 'lengua', 'boca'):
        p[k] = max(0.0, p[k])
    p.update(extra)
    return p


def clips():
    """Los 37 fotogramas en orden de hoja: {clip: (fps, [poses])}."""
    R, A, E = INICIO, AMENAZA, EMBESTIDA
    return {
        'idle': (6, [en_idle(i) for i in range(6)]),
        'parpadeo': (16, [dict(R, parpado=0.45), dict(R, parpado=1.0), dict(R, parpado=0.35)]),
        # se encoge un instante, sube, se pasa de largo y asienta
        'amenaza': (12, [mezcla(R, A, -0.12, parpado=0.5, y=R['y'] + 2.5),
                         mezcla(R, A, 0.40, boca=0.0, cola=-3.0, punta=-10.0),
                         mezcla(R, A, 0.85, boca=16.0, cola=4.0, punta=-26.0),
                         mezcla(R, A, 1.0, capucha=1.08, boca=20.0, corona=1.25, y=A['y'] + 1.0, cola=12.0, punta=-20.0),
                         A]),
        'siseo': (12, [dict(A, boca=15.0, lengua=0.0, y=A['y'] - 0.5),
                       dict(A, boca=34.0, lengua=0.55, onda=0.0, x=A['x'] + 1, cabeceo=-7.0, punta=-4.0),
                       dict(A, boca=42.0, lengua=1.0, onda=1.4, x=A['x'] + 2, y=A['y'] + 1, cabeceo=-6.0, corona=1.2, capucha=1.05, punta=-22.0),
                       dict(A, boca=40.0, lengua=1.0, onda=3.6, x=A['x'] + 2, y=A['y'] + 1, cabeceo=-6.0, capucha=1.05, punta=-4.0),
                       dict(A, boca=30.0, lengua=0.6, onda=0.6, x=A['x'] + 1, punta=-22.0),
                       dict(A, boca=14.0, lengua=0.0)]),
        # latigazo: la raíz manda y la punta va un paso por detrás
        'cola': (8, [dict(R, cola=R['cola'] + c, punta=R['punta'] + p, curva=R['curva'] + 0.08 * c) for c, p in
                     ((1, 4), (9, -16), (15, 2), (2, 34), (-5, 20), (-2, -6))]),
        # recoge, avanza acelerando, golpea y rebota un poco
        'ataque': (16, [mezcla(A, E, 0, x=80.0, y=47.0, esc=1.0, cabeceo=-2.0, boca=14.0, capucha=1.0, alza=-2.0, cola=-4.0, punta=-20.0),
                        mezcla(A, E, 0.30, boca=30.0, cola=-2.0, punta=-26.0),
                        mezcla(A, E, 0.72, boca=46.0, cola=6.0, punta=-20.0),
                        mezcla(A, E, 1.0, x=106.0, y=67.5, esc=1.52, boca=52.0, cola=14.0, punta=22.0, corona=1.3),
                        mezcla(A, E, 1.0, x=104.0, y=66.0, esc=1.46, boca=47.0, cola=15.0, punta=26.0),
                        E]),
        'regreso': (10, [mezcla(E, R, 0.28, boca=26.0, cola=6.0, punta=20.0),
                         mezcla(E, R, 0.62, boca=8.0, cola=-1.0, punta=14.0),
                         mezcla(E, R, 0.90, boca=0.0, parpado=0.5),
                         mezcla(E, R, 1.05, boca=0.0, parpado=0.0, capucha=0.0, corona=0.0, fuego=0.0),
                         R]),
    }


def renderizar(pose):
    """Pose -> matriz RGBA de 160x160."""
    L = Lienzo()
    pintar_cuerpo(L, pose)
    pintar_cabeza(L, pose)
    return TABLA[resolver(L)]


def principal():
    aqui = os.path.dirname(os.path.abspath(__file__))
    salida = sys.argv[1] if len(sys.argv) > 1 else os.path.join(aqui, '..', 'src', 'assets', 'sprites')
    os.makedirs(salida, exist_ok=True)
    meta, poses = {}, []
    for nombre, (fps, lista) in clips().items():
        meta[nombre] = {'inicio': len(poses), 'cantidad': len(lista), 'fps': fps}
        poses += lista
    hoja = np.zeros((-(-len(poses) // COLUMNAS) * LADO, COLUMNAS * LADO, 4), np.uint8)
    for i, p in enumerate(poses):
        y, x = i // COLUMNAS * LADO, i % COLUMNAS * LADO
        hoja[y:y + LADO, x:x + LADO] = renderizar(p)
    Image.fromarray(hoja).save(os.path.join(salida, 'serpiente-guardian.png'), optimize=True)
    datos = {'ancho': LADO, 'alto': LADO, 'columnas': COLUMNAS, 'total': len(poses), 'clips': meta}
    with open(os.path.join(salida, 'serpiente-guardian.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(datos, indent=2))
    print(f'{len(poses)} fotogramas en {os.path.abspath(salida)}')


if __name__ == '__main__':
    principal()
