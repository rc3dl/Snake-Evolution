#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generador de la serpiente guardián en pixel art.

Qué hace
--------
Dibuja, fotograma a fotograma, a la serpiente protagonista del campamento y
escribe dos archivos en `src/assets/sprites/` (Vite los empaqueta con hash):

  - serpiente-guardian.png  -> spritesheet (rejilla de fotogramas de 160x160)
  - serpiente-guardian.json -> tamaño de fotograma, columnas y clips

Cómo funciona
-------------
No parte de una imagen: todos los fotogramas se construyen con el MISMO
modelo (cuerpo = tubo siguiendo una curva, cabeza = polígonos con mandíbula
articulada) y solo cambian los parámetros de la pose. Por eso la anatomía y
las proporciones son idénticas en todos los fotogramas.

Reglas pixel art que respeta
----------------------------
  - Sin suavizado: cada píxel pertenece a una paleta fija de ~30 colores.
  - Sombreado por niveles (5-6 tonos por rampa), luz arriba a la izquierda.
  - Contorno de 1 px, sombras de contacto entre vueltas y escamas en celdas.

Uso
---
    python3 herramientas/generar_serpiente.py

Requiere Pillow y NumPy. El resultado se guarda en el repositorio, así que
solo hace falta volver a ejecutarlo si se quiere cambiar el dibujo.
"""

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

ANCHO, ALTO = 160, 160   # tamaño de cada fotograma (resolución base)
DESPL_X, DESPL_Y = -3, 16   # desplazamiento global del dibujo dentro del fotograma
COLUMNAS = 8             # fotogramas por fila en el spritesheet


# ---------------------------------------------------------------------------
# Paleta (limitada y consistente)
# ---------------------------------------------------------------------------
def rgb(hexa):
    return tuple(int(hexa[i:i + 2], 16) for i in (1, 3, 5))


VERDE = [rgb(c) for c in ('#06201c', '#0e3a33', '#16584a', '#22826a', '#35b78c', '#7be6b8')]
ORO = [rgb(c) for c in ('#2e1f08', '#5c3f10', '#9a6e1c', '#d6a52e', '#fbdd78')]
CONTORNO_VERDE = rgb('#03100d')
CONTORNO_ORO = rgb('#241606')
BOCA = [rgb(c) for c in ('#2a0610', '#5e0f20', '#9c1b30', '#d63048')]
LENGUA = [rgb(c) for c in ('#a3162b', '#e6384f', '#ff8a96')]
COLMILLO = [rgb(c) for c in ('#8f876c', '#e9e2c4', '#fffbe8')]
OJO = [rgb(c) for c in ('#6e0d0d', '#e02810', '#ff9a1c', '#fff2a8')]

# Luz: arriba a la izquierda y hacia el espectador.
_L = np.array([-0.55, -0.65, 0.52])
LUZ = _L / np.linalg.norm(_L)


# ---------------------------------------------------------------------------
# Utilidades geométricas
# ---------------------------------------------------------------------------
def catmull_rom(puntos, pasos=24):
    """Curva suave que pasa por todos los puntos de control (N columnas)."""
    p = np.asarray(puntos, float)
    ext = np.vstack([p[0] * 2 - p[1], p, p[-1] * 2 - p[-2]])
    salida = []
    for i in range(len(p) - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        for t in np.linspace(0, 1, pasos, endpoint=False):
            t2, t3 = t * t, t * t * t
            salida.append(0.5 * ((2 * p1) + (-p0 + p2) * t
                                 + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                                 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    salida.append(p[-1])
    return np.array(salida)


def remuestrear(curva, paso=0.4):
    """Reparte la curva en muestras equidistantes (por longitud de arco)."""
    d = np.hypot(np.diff(curva[:, 0]), np.diff(curva[:, 1]))
    s = np.concatenate([[0], np.cumsum(d)])
    nuevo = np.arange(0, s[-1], paso)
    res = np.column_stack([np.interp(nuevo, s, curva[:, k]) for k in range(curva.shape[1])])
    return res, nuevo


def desplazar(arr, dy, dx, relleno):
    """out[y, x] = arr[y + dy, x + dx] (lo que queda fuera se rellena)."""
    out = np.full_like(arr, relleno)
    h, w = arr.shape
    ys0, ys1 = max(0, -dy), min(h, h - dy)
    xs0, xs1 = max(0, -dx), min(w, w - dx)
    out[ys0:ys1, xs0:xs1] = arr[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx]
    return out


def mascara_poligono(puntos):
    """Rasteriza un polígono sin suavizado y devuelve un booleano (ALTO, ANCHO)."""
    img = Image.new('L', (ANCHO, ALTO), 0)
    ImageDraw.Draw(img).polygon([(float(x), float(y)) for x, y in puntos], fill=255)
    return np.array(img) > 0


def dilatar(m):
    r = m.copy()
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        r |= desplazar(m, dy, dx, False)
    return r


def erosionar(m):
    r = m.copy()
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        r &= desplazar(m, dy, dx, False)
    return r


# ---------------------------------------------------------------------------
# Cuerpo: tubo que sigue una curva
# ---------------------------------------------------------------------------
# Cada punto de control: (x, y, z, radio, giro_vientre, espinas, ancho_vientre)
#   z            -> profundidad (más alto = más cerca del espectador)
#   giro_vientre -> ángulo (rad) del vientre dorado respecto a la normal
#   espinas      -> 1 si lleva placas doradas en el lomo
#   ancho_vientre-> semiancho angular (rad) de la franja dorada del vientre
def puntos_cuerpo_fijos(cola):
    """Cola y anillo del cuerpo (no cambian de forma salvo por el balanceo)."""
    v = math.radians(-78)
    w = 0.85
    cola_pts = np.array([
        (112, 60, .05, 1.0, v, 1, w),
        (119, 53, .05, 1.8, v, 1, w),
        (129, 52, .05, 3.2, v, 1, w),
        (137, 62, .05, 4.8, v, 1, w),
        (141, 78, .10, 6.2, v, 1, w),
    ], float)
    # La cola gira alrededor del punto donde se une al anillo.
    pivote = cola_pts[-1, :2].copy()
    ang = math.radians(cola * 9)
    c, s = math.cos(ang), math.sin(ang)
    for i in range(len(cola_pts) - 1):
        peso = (len(cola_pts) - 1 - i) / (len(cola_pts) - 1)
        a2 = ang * peso
        c, s = math.cos(a2), math.sin(a2)
        dx, dy = cola_pts[i, 0] - pivote[0], cola_pts[i, 1] - pivote[1]
        cola_pts[i, 0] = pivote[0] + dx * c - dy * s
        cola_pts[i, 1] = pivote[1] + dx * s + dy * c

    anillo = np.array([
        (138, 96, .15, 7.6, v, 1, w),
        (126, 114, .35, 8.6, v, 1, w),
        (104, 126, .60, 9.4, v, 0, w),
        (78, 130, .75, 10.0, v, 0, w),
        (52, 127, .80, 10.0, v, 0, w),
        (30, 117, .70, 9.6, v, 1, w),
        (19, 101, .50, 9.2, v, 1, w),
        (22, 84, .30, 8.8, v, 1, w),
        (33, 71, .20, 8.4, v, 1, w),
        (50, 66, .15, 8.2, v, 1, w),
        (66, 73, .35, 8.4, math.radians(-30), 0, w),
        (76, 88, .60, 8.8, math.radians(-10), 0, w),
    ], float)
    return np.vstack([cola_pts, anillo])


def puntos_cuello(pose):
    """Cuello: curva de Bézier desde la base del anillo hasta la nuca."""
    base = np.array([75.0 + DESPL_X, 97.0 + DESPL_Y])
    cab = np.array([pose['hx'], pose['hy']], float)
    th = math.radians(pose['theta'])
    dir_cab = np.array([math.cos(th), math.sin(th)])
    nuca = cab - dir_cab * 9.0 * pose['k']
    c1 = base + np.array([-3.0, -31.0 - pose.get('estira', 0)])
    c2 = nuca - dir_cab * 27.0 * max(1.0, pose['k'] * 0.85)
    pts = []
    for t in np.linspace(0, 1, 8)[1:]:
        u = 1 - t
        p = u ** 3 * base + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t ** 3 * nuca
        radio = 8.8 - 1.2 * t + 0.9 * math.sin(math.pi * t) * 0.4
        pts.append((p[0], p[1], 0.95, radio * pose['grosor'], math.radians(-4 + 8 * t), 1 if t < 0.8 else 0, 0.86))
    return np.array(pts, float)


def renderizar_cuerpo(ctrl, pose):
    """Devuelve (imagen RGBA, z por pixel) con el cuerpo ya sombreado."""
    curva = catmull_rom(ctrl)
    m, s = remuestrear(curva)
    x, y, z, r, giro, esp, anch = m.T
    r = np.maximum(r, 0.9)
    tx, ty = np.gradient(x), np.gradient(y)
    n = np.hypot(tx, ty) + 1e-9
    tx, ty = tx / n, ty / n
    nx, ny = -ty, tx

    zbuf = np.full((ALTO, ANCHO), -1e9)
    dueno = np.full((ALTO, ANCHO), -1, dtype=int)
    for i in range(len(x)):
        ri = r[i]
        x0, x1 = max(0, int(x[i] - ri - 1)), min(ANCHO, int(x[i] + ri + 2))
        y0, y1 = max(0, int(y[i] - ri - 1)), min(ALTO, int(y[i] + ri + 2))
        if x0 >= x1 or y0 >= y1:
            continue
        ys, xs = np.mgrid[y0:y1, x0:x1]
        d2 = (xs + 0.5 - x[i]) ** 2 + (ys + 0.5 - y[i]) ** 2
        dentro = d2 <= ri * ri
        clave = z[i] + 0.05 * (1 - np.sqrt(d2) / ri)
        mejor = dentro & (clave > zbuf[y0:y1, x0:x1])
        sub_z = zbuf[y0:y1, x0:x1]
        sub_o = dueno[y0:y1, x0:x1]
        sub_z[mejor] = clave[mejor]
        sub_o[mejor] = i

    cub = dueno >= 0
    img = np.zeros((ALTO, ANCHO, 4), np.uint8)
    zpix = np.full((ALTO, ANCHO), -1e9)
    spix = np.full((ALTO, ANCHO), -1e9)
    es_oro = np.zeros((ALTO, ANCHO), bool)

    ys, xs = np.nonzero(cub)
    o = dueno[ys, xs]
    dx, dy = xs + 0.5 - x[o], ys + 0.5 - y[o]
    a = np.clip((dx * nx[o] + dy * ny[o]) / r[o], -1, 1)
    psi = np.arcsin(a)
    cosp = np.sqrt(1 - a * a)
    lam = nx[o] * a * LUZ[0] + ny[o] * a * LUZ[1] + cosp * LUZ[2]
    u = np.clip((lam + 0.25) / 1.2, 0, 0.999)
    u_verde = u ** 1.9   # el lomo es verde muy oscuro con brillos turquesa

    # --- vientre dorado (placas) frente a lomo verde (escamas) ---
    oro = np.abs(psi - giro[o]) < anch[o]
    so = s[o]
    v_lat = a * r[o]

    niv_v = np.floor(u_verde * 5.99).astype(int)
    fila = np.floor((v_lat + 100) / 3.0).astype(int)
    desf = (fila % 2) * 1.5
    col = np.floor((so + desf) / 3.0).astype(int)
    lu = (so + desf) - col * 3.0
    lv = (v_lat + 100) - fila * 3.0
    azar = ((fila * 73856093) ^ (col * 19349663)) % 100
    niv_v = niv_v - ((lv < 1.0).astype(int)) - ((lu < 1.0) & (lv >= 1.0)).astype(int)
    niv_v = niv_v + (((lu >= 1.0) & (lu < 2.0) & (lv >= 1.0) & (lv < 2.0)).astype(int))
    niv_v = niv_v - (azar < 26).astype(int) - (azar < 8).astype(int) + (azar > 93).astype(int)
    # línea de unión entre el vientre y el lomo
    costura = np.abs(np.abs(psi - giro[o]) - anch[o]) < 0.13
    niv_v = np.where(costura & ~oro, 0, niv_v)
    niv_v = np.clip(niv_v, 0, 5)

    niv_o = np.floor(u * 4.99).astype(int)
    fase = np.mod(so, 4.6)
    niv_o = niv_o - (fase < 0.9).astype(int) + ((fase >= 1.6) & (fase < 2.6) & (niv_o >= 2)).astype(int)
    niv_o = np.clip(niv_o, 0, 4)

    # --- sombras de contacto y contornos entre vueltas ---
    zo = z[o]
    zimg = np.full((ALTO, ANCHO), -1e9)
    simg = np.full((ALTO, ANCHO), -1e9)
    zimg[ys, xs] = zo
    simg[ys, xs] = so
    zpix, spix = zimg, simg

    sombra = np.zeros((ALTO, ANCHO), bool)
    for dy_, dx_ in ((-1, -1), (-2, -2), (-1, 0), (0, -1), (-2, -1), (-1, -2), (-3, -3)):
        nb_c = desplazar(cub, dy_, dx_, False)
        nb_z = desplazar(zimg, dy_, dx_, -1e9)
        nb_s = desplazar(simg, dy_, dx_, -1e9)
        sombra |= cub & nb_c & (nb_z > zimg + 0.15) & (np.abs(nb_s - simg) > 12)

    borde = np.zeros((ALTO, ANCHO), bool)
    for dy_, dx_ in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        nb_c = desplazar(cub, dy_, dx_, False)
        nb_z = desplazar(zimg, dy_, dx_, -1e9)
        nb_s = desplazar(simg, dy_, dx_, -1e9)
        borde |= cub & ~nb_c
        borde |= cub & nb_c & (zimg - nb_z > 0.15) & (np.abs(nb_s - simg) > 12)

    # --- pintar ---
    es_oro[ys, xs] = oro
    sombra_v = sombra[ys, xs]
    niv_v = np.clip(niv_v - 2 * sombra_v, 0, 5)
    niv_o = np.clip(niv_o - 2 * sombra_v, 0, 4)
    for k in range(len(ys)):
        yy, xx = ys[k], xs[k]
        c = ORO[niv_o[k]] if oro[k] else VERDE[niv_v[k]]
        img[yy, xx] = (*c, 255)
    for yy, xx in zip(*np.nonzero(borde)):
        img[yy, xx] = (*(CONTORNO_ORO if es_oro[yy, xx] else CONTORNO_VERDE), 255)

    # --- placas doradas del lomo ---
    zspine = zpix.copy()
    idx_esp = np.nonzero(esp > 0.5)[0]
    ultimo = -1
    for i in idx_esp:
        celda = int(s[i] // 8.5)
        if celda == ultimo:
            continue
        ultimo = celda
        base = np.array([x[i] + nx[i] * r[i] * 0.9, y[i] + ny[i] * r[i] * 0.9])
        tang = np.array([tx[i], ty[i]])
        nor = np.array([nx[i], ny[i]])
        largo = 3.0 + 0.5 * (celda % 2)
        pts = [base - tang * 1.9, base + tang * 1.2, base + nor * largo - tang * 2.2]
        m_sp = mascara_poligono(pts)
        m_ol = dilatar(m_sp) & ~m_sp
        libre = (zpix < z[i] - 0.1)
        pintar_ol = m_ol & libre
        for yy, xx in zip(*np.nonzero(pintar_ol)):
            img[yy, xx] = (*CONTORNO_ORO, 255)
        pintar = m_sp & (zpix < z[i] + 0.04)
        for yy, xx in zip(*np.nonzero(pintar)):
            # punta clara, base oscura
            d = np.dot(np.array([xx + 0.5, yy + 0.5]) - base, nor)
            niv = 4 if d > largo * 0.55 else 3 if d > largo * 0.2 else 2
            img[yy, xx] = (*ORO[niv], 255)
        zspine[m_sp | pintar_ol] = np.maximum(zspine[m_sp | pintar_ol], z[i] + 0.03)
    return img, zspine


# ---------------------------------------------------------------------------
# Cabeza (perfil con mandíbula articulada)
# ---------------------------------------------------------------------------
CRANEO = [(-12, -3), (-9, -9), (-2, -12.5), (7, -11), (16, -7.5), (24, -4), (28, -1.5),
          (28.5, 1), (20, 2.2), (10, 3), (0, 3.5), (-8, 4.5), (-12, 3)]
MANDIBULA = [(-8, 4.5), (0, 3.5), (10, 3.2), (20, 2.4), (27, 1.6), (26, 4.0), (18, 6.0),
             (6, 7.4), (-4, 7.6), (-10, 6.8)]
BISAGRA = (-8.0, 4.0)
CRESTA = [
    [(-6, -11), (-10, -8), (-19, -17)],
    [(-10, -7), (-12, -3), (-22, -10)],
    [(-11, -1), (-12, 3), (-21, 0)],
    [(-2, -12.6), (-6, -11), (-10, -19)],
]


def _a_pantalla(pts, hx, hy, th, k):
    d = np.array([math.cos(th), math.sin(th)])
    p = np.array([-math.sin(th), math.cos(th)])
    return [tuple(np.array([hx, hy]) + k * (f * d + l * p)) for f, l in pts]


def _rotar(pt, centro, ang):
    f, l = pt[0] - centro[0], pt[1] - centro[1]
    c, s = math.cos(ang), math.sin(ang)
    return (centro[0] + f * c - l * s, centro[1] + f * s + l * c)


def dibujar_cabeza(img, zpix, pose):
    hx, hy, k = pose['hx'], pose['hy'], pose['k']
    th = math.radians(pose['theta'])
    jaw = math.radians(pose['jaw'])
    d = np.array([math.cos(th), math.sin(th)])
    p = np.array([-math.sin(th), math.cos(th)])

    def coords_locales(mask):
        ys, xs = np.nonzero(mask)
        rx, ry = xs + 0.5 - hx, ys + 0.5 - hy
        f = (rx * d[0] + ry * d[1]) / k
        l = (rx * p[0] + ry * p[1]) / k
        return ys, xs, f, l

    cap = np.zeros((ALTO, ANCHO), bool)   # todo lo que ocupa la cabeza

    def aplicar_contorno(mask):
        borde = mask & ~erosionar(mask)
        for yy, xx in zip(*np.nonzero(borde)):
            img[yy, xx] = (*CONTORNO_VERDE, 255)

    # --- cresta dorada (detrás del cráneo) ---
    for tri in CRESTA:
        m = mascara_poligono(_a_pantalla(tri, hx, hy, th, k))
        ol = dilatar(m) & ~m
        for yy, xx in zip(*np.nonzero(ol)):
            img[yy, xx] = (*CONTORNO_ORO, 255)
        ys, xs, f, l = coords_locales(m)
        for yy, xx, ff in zip(ys, xs, f):
            img[yy, xx] = (*ORO[4 if ff < tri[2][0] * 0.8 else 3 if ff < tri[0][0] - 1 else 2], 255)
        cap |= m | ol

    # --- interior de la boca ---
    abierta = pose['jaw'] > 2.0
    mand_pts = [_rotar(q, BISAGRA, jaw) for q in MANDIBULA]
    if abierta:
        punta_sup = (27.6, 1.4)
        punta_inf = _rotar((26.2, 3.0), BISAGRA, jaw)
        m_int = mascara_poligono(_a_pantalla([BISAGRA, punta_sup, punta_inf], hx, hy, th, k))
        ys, xs, f, l = coords_locales(m_int)
        for yy, xx, ff in zip(ys, xs, f):
            img[yy, xx] = (*(BOCA[0] if ff < 4 else BOCA[1] if ff < 13 else BOCA[2]), 255)
        cap |= m_int

    # --- lengua apoyada en la mandíbula (se ve cuando la boca está abierta) ---
    if abierta:
        med = jaw * 0.5
        pts_l = [_rotar((2.0, 3.0), BISAGRA, med), _rotar((24.0, 2.2), BISAGRA, med),
                 _rotar((24.0, 4.4), BISAGRA, med), _rotar((2.0, 5.4), BISAGRA, med)]
        m_l = mascara_poligono(_a_pantalla(pts_l, hx, hy, th, k))
        ys, xs, f, l = coords_locales(m_l)
        for yy, xx, ff in zip(ys, xs, f):
            img[yy, xx] = (*(LENGUA[0] if (xx + yy) % 3 else LENGUA[1]), 255)
        cap |= m_l

    # --- mandíbula inferior (dorada, con placas) ---
    m_man = mascara_poligono(_a_pantalla(mand_pts, hx, hy, th, k))
    ys, xs, f, l = coords_locales(m_man)
    for yy, xx, ff, ll in zip(ys, xs, f, l):
        lb = (ll - 3.5) / 4.2
        niv = 3 if lb < 0.35 else 2 if lb < 0.8 else 1
        if (ff % 3.4) < 0.9:
            niv -= 1
        img[yy, xx] = (*ORO[max(0, niv)], 255)
    ol_man = m_man & ~erosionar(m_man)
    for yy, xx in zip(*np.nonzero(ol_man)):
        img[yy, xx] = (*CONTORNO_ORO, 255)
    cap |= m_man

    # --- lengua (sale por delante de la boca; trazo de 2 px y horquilla) ---
    if pose['tongue'] > 0.5:
        largo = pose['tongue']
        fase = pose.get('lengua_fase', 0.0)
        raiz = (22.0, 3.0 + 2.0 * math.sin(jaw))

        def punto_lengua(f, l, col):
            sx, sy = _a_pantalla([(f, l)], hx, hy, th, k)[0]
            for ox in (0, 1):
                for oy in (0, 1):
                    ix, iy = int(sx) + ox, int(sy) + oy
                    if 0 <= ix < ANCHO and 0 <= iy < ALTO:
                        img[iy, ix] = (*col, 255)

        for t_ in np.linspace(0, 1, 26):
            punto_lengua(raiz[0] + largo * t_, raiz[1] + 2.4 * t_ + math.sin(t_ * 5 + fase) * 1.6 * t_,
                         LENGUA[0] if t_ < 0.15 else LENGUA[1])
        f_end = raiz[0] + largo
        l_end = raiz[1] + 2.4 + math.sin(5 + fase) * 1.6
        for sg in (-1, 1):
            for j in range(1, 5):
                punto_lengua(f_end + j * 1.0, l_end + sg * j * 1.1, LENGUA[2 if j >= 3 else 1])

    # --- cráneo (verde, con escamas) ---
    m_cr = mascara_poligono(_a_pantalla(CRANEO, hx, hy, th, k))
    ys, xs, f, l = coords_locales(m_cr)
    for yy, xx, ff, ll in zip(ys, xs, f, l):
        u = float(np.clip(1.0 - (ll + 12) / 19.0, 0.12, 0.99))
        niv = int(u * 5.99)
        fila = int(math.floor((ll + 100) / 3.0))
        desf = (fila % 2) * 1.5
        col = int(math.floor((ff + 100 + desf) / 3.0))
        lu = (ff + 100 + desf) - col * 3.0
        lv = (ll + 100) - fila * 3.0
        if lv < 1.0:
            niv -= 1
        elif lu < 1.0:
            niv -= 1
        elif 1.0 <= lu < 2.0 and 1.0 <= lv < 2.0:
            niv += 1
        if ((fila * 73856093) ^ (col * 19349663)) % 100 < 20:
            niv -= 1
        if ff < -7:
            niv -= 1
        if ll > 0.2 and ll < 2.7 and ff > 2:     # labiales doradas
            img[yy, xx] = (*ORO[3 if (ff % 3.2) > 0.9 else 2], 255)
            continue
        img[yy, xx] = (*VERDE[int(np.clip(niv, 0, 5))], 255)
    # ceja oscura que da la mirada amenazante
    ceja = mascara_poligono(_a_pantalla([(1.5, -10.2), (14.0, -6.6), (14.0, -8.6), (3.5, -11.6)], hx, hy, th, k))
    for yy, xx in zip(*np.nonzero(ceja & m_cr)):
        img[yy, xx] = (*VERDE[0], 255)
    aplicar_contorno(m_cr)
    cap |= m_cr

    # --- fosa nasal ---
    nx_, ny_ = _a_pantalla([(25.2, -2.2)], hx, hy, th, k)[0]
    img[int(ny_), int(nx_)] = (*VERDE[0], 255)

    # --- ojos: elipse en coordenadas de la cabeza (crece con ella) ---
    abierto = pose['eye']
    brillo = pose['glow']
    ecx, ecy = 8.8, -5.8
    rf = 3.1                                   # semieje largo (adelante-atrás)
    rl = max(0.35, 2.0 * abierto)              # semieje corto: parpadeo
    # resplandor: halo rojo con trama de ajedrez (solo si el brillo es alto)
    if brillo > 0.55:
        yy_, xx_ = np.nonzero(m_cr)
        rx, ry = xx_ + 0.5 - hx, yy_ + 0.5 - hy
        ff = (rx * d[0] + ry * d[1]) / k
        ll = (rx * p[0] + ry * p[1]) / k
        dist = np.sqrt(((ff - ecx) / (rf + 2.2)) ** 2 + ((ll - ecy) / (2.0 + 2.2)) ** 2)
        for yy, xx, dd in zip(yy_, xx_, dist):
            if dd < 1.0 and (xx + yy) % 2 == 0:
                img[yy, xx] = (*BOCA[2], 255)
    yy_, xx_ = np.nonzero(m_cr)
    rx, ry = xx_ + 0.5 - hx, yy_ + 0.5 - hy
    ff = (rx * d[0] + ry * d[1]) / k
    ll = (rx * p[0] + ry * p[1]) / k
    dist = np.sqrt(((ff - ecx) / rf) ** 2 + ((ll - ecy) / rl) ** 2)
    for yy, xx, dd in zip(yy_, xx_, dist):
        if dd > 1.0:
            continue
        if abierto < 0.25:
            col = VERDE[0]
        elif dd < 0.36:
            col = OJO[3] if brillo > 0.55 else OJO[2]
        elif dd < 0.72:
            col = OJO[2]
        else:
            col = OJO[1]
        img[yy, xx] = (*col, 255)

    # --- colmillos (superiores e inferiores) ---
    colm = pose.get('colmillo', 1.0)
    largo_c = (4.6 + 0.9 * math.sin(jaw)) * colm
    for fx in (17.0, 22.0):
        tri = [(fx, 2.0), (fx + 2.4, 2.0), (fx + 1.2, 2.0 + largo_c)]
        m_c = mascara_poligono(_a_pantalla(tri, hx, hy, th, k))
        ys, xs, f, l = coords_locales(m_c)
        for yy, xx, ll in zip(ys, xs, l):
            img[yy, xx] = (*COLMILLO[2 if ll < 2.0 + largo_c * 0.5 else 1], 255)
        ol = dilatar(m_c) & ~m_c & ~m_cr
        for yy, xx in zip(*np.nonzero(ol)):
            if not (m_man[yy, xx] and not abierta):
                img[yy, xx] = (*CONTORNO_VERDE, 255)
        cap |= m_c
    if abierta:
        for fx in (21.0, 25.0):
            base_l = 3.0
            tri = [_rotar((fx, base_l), BISAGRA, jaw), _rotar((fx + 2.0, base_l), BISAGRA, jaw),
                   _rotar((fx + 1.0, base_l - 2.6), BISAGRA, jaw)]
            m_c = mascara_poligono(_a_pantalla(tri, hx, hy, th, k))
            for yy, xx in zip(*np.nonzero(m_c)):
                img[yy, xx] = (*COLMILLO[1], 255)
    return cap


# ---------------------------------------------------------------------------
# Poses y animaciones
# ---------------------------------------------------------------------------
REPOSO = dict(hx=104.0, hy=60.0, theta=38.0, k=1.5, jaw=0.0, tongue=0.0, eye=1.0,
              glow=0.4, cola=0.0, grosor=1.0, estira=0.0, colmillo=1.0, lengua_fase=0.0)
AMENAZA = dict(REPOSO, hx=100.0, hy=34.0, theta=10.0, k=1.6, jaw=5.0, glow=1.0, estira=8.0)
PREPARA = dict(REPOSO, hx=84.0, hy=30.0, theta=-8.0, k=1.6, jaw=16.0, glow=1.0, estira=12.0, grosor=1.04)
EMBESTIDA = dict(REPOSO, hx=98.0, hy=70.0, theta=30.0, k=1.95, jaw=34.0, glow=1.0, estira=-8.0, grosor=1.15)


def mezclar(a, b, t):
    return {key: (a[key] + (b[key] - a[key]) * t) if isinstance(a[key], float) else a[key] for key in a}


def suave(t):
    return t * t * (3 - 2 * t)


def animacion_idle():
    cuadros = []
    for i in range(6):
        resp = math.sin(2 * math.pi * i / 6)
        cuadros.append(dict(REPOSO, hy=REPOSO['hy'] + round(resp * 1.0),
                            theta=REPOSO['theta'] + resp * 1.2,
                            grosor=1.0 + 0.04 * resp, cola=0.25 * math.sin(2 * math.pi * i / 6 + 1.2)))
    return cuadros


def animacion_parpadeo():
    return [dict(REPOSO, eye=v) for v in (0.5, 0.0, 0.5)]


def animacion_amenaza():
    return [mezclar(REPOSO, AMENAZA, suave(t)) for t in (0.18, 0.42, 0.68, 0.9, 1.0)]


def animacion_siseo():
    mandibula = [8, 20, 30, 30, 20, 8]
    lengua = [0, 6, 8, 4, 7, 0]
    avance = [0, 1, 3, 2, 1, 0]
    cuadros = []
    for i in range(6):
        cuadros.append(dict(AMENAZA, jaw=float(mandibula[i]), tongue=float(lengua[i]),
                            hx=AMENAZA['hx'] + avance[i], lengua_fase=i * 1.3))
    return cuadros


def animacion_cola():
    balanceo = [-1.0, -0.5, 0.2, 1.0, 0.5, -0.2]
    return [dict(REPOSO, cola=b, hy=REPOSO['hy'] + (1 if i in (2, 3) else 0)) for i, b in enumerate(balanceo)]


def animacion_ataque():
    return [
        dict(PREPARA),
        mezclar(PREPARA, EMBESTIDA, 0.30),
        mezclar(PREPARA, EMBESTIDA, 0.62),
        dict(EMBESTIDA),
        dict(EMBESTIDA, hx=EMBESTIDA['hx'] + 2.0, hy=EMBESTIDA['hy'] + 2.0, k=2.0, jaw=30.0),
        dict(EMBESTIDA, hx=EMBESTIDA['hx'] + 2.0, hy=EMBESTIDA['hy'] + 1.0, k=1.98, jaw=16.0),
    ]


def animacion_regreso():
    return [mezclar(EMBESTIDA, REPOSO, suave(t)) | dict(jaw=j, glow=g)
            for t, j, g in ((0.2, 30.0, 1.0), (0.45, 14.0, 0.9), (0.7, 6.0, 0.7), (0.9, 1.0, 0.5), (1.0, 0.0, 0.35))]


CLIPS = [
    ('idle', animacion_idle, 6),
    ('parpadeo', animacion_parpadeo, 16),
    ('amenaza', animacion_amenaza, 12),
    ('siseo', animacion_siseo, 12),
    ('cola', animacion_cola, 8),
    ('ataque', animacion_ataque, 16),
    ('regreso', animacion_regreso, 10),
]


# ---------------------------------------------------------------------------
# Ensamblado
# ---------------------------------------------------------------------------
def renderizar_fotograma(pose):
    pose = dict(pose, hx=pose['hx'] + DESPL_X, hy=pose['hy'] + DESPL_Y)
    fijos = puntos_cuerpo_fijos(pose['cola'])
    fijos[:, 0] += DESPL_X      # el cuello ya viene desplazado (usa hx, hy y la base desplazados)
    fijos[:, 1] += DESPL_Y
    ctrl = np.vstack([fijos, puntos_cuello(pose)])
    img, zpix = renderizar_cuerpo(ctrl, pose)
    dibujar_cabeza(img, zpix, pose)
    return img


def main():
    raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    salida = os.path.join(raiz, 'src', 'assets', 'sprites')
    os.makedirs(salida, exist_ok=True)

    fotogramas = []
    meta = {}
    for nombre, fabrica, fps in CLIPS:
        poses = fabrica()
        meta[nombre] = {'inicio': len(fotogramas), 'cantidad': len(poses), 'fps': fps}
        for pose in poses:
            fotogramas.append(renderizar_fotograma(pose))
        print(f'  {nombre}: {len(poses)} fotogramas', file=sys.stderr)

    filas = math.ceil(len(fotogramas) / COLUMNAS)
    hoja = Image.new('RGBA', (COLUMNAS * ANCHO, filas * ALTO), (0, 0, 0, 0))
    for i, fot in enumerate(fotogramas):
        hoja.paste(Image.fromarray(fot, 'RGBA'), ((i % COLUMNAS) * ANCHO, (i // COLUMNAS) * ALTO))
    hoja.save(os.path.join(salida, 'serpiente-guardian.png'), optimize=True)

    with open(os.path.join(salida, 'serpiente-guardian.json'), 'w', encoding='utf-8') as f:
        json.dump({'ancho': ANCHO, 'alto': ALTO, 'columnas': COLUMNAS,
                   'total': len(fotogramas), 'clips': meta}, f, ensure_ascii=False, indent=2)
    print(f'Spritesheet: {hoja.size[0]}x{hoja.size[1]} con {len(fotogramas)} fotogramas -> {salida}')


if __name__ == '__main__':
    main()
