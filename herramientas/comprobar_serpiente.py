#!/usr/bin/env python3
"""Comprueba la hoja de la serpiente guardiana.

Uso:  python comprobar.py [carpeta_con_la_hoja] [json_de_referencia]
Sin argumentos mira junto a este script. Ejecuta el generador dos veces en carpetas temporales para
medir el tiempo y confirmar que los bytes son idénticos. Sale con código 1 si algo falla.
"""
import json
import os
import subprocess
import sys
import tempfile
import time

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
CARPETA = sys.argv[1] if len(sys.argv) > 1 else AQUI
NOMBRES = ('serpiente-guardian.png', 'serpiente-guardian.json')
LADO, FILAS_BASE = 160, 6
fallos = []


def dato(nombre, ok, valor):
    print(f"{'BIEN ' if ok else 'FALLO'} {nombre}: {valor}")
    if not ok:
        fallos.append(nombre)


def leer(c, n):
    with open(os.path.join(c, n), 'rb') as f:
        return f.read()


im = Image.open(os.path.join(CARPETA, NOMBRES[0]))
dato('tamaño y modo', im.size == (1280, 800) and im.mode == 'RGBA', (im.size, im.mode))
hoja = np.array(im)
datos = json.loads(leer(CARPETA, NOMBRES[1]))
clips = datos['clips']
dato('alfa', set(np.unique(hoja[..., 3])) <= {0, 255}, np.unique(hoja[..., 3]).tolist())
colores = len(np.unique(hoja[hoja[..., 3] > 0], axis=0))
dato('colores', colores <= 40, colores)

F = [hoja[i // 8 * LADO:i // 8 * LADO + LADO, i % 8 * LADO:i % 8 * LADO + LADO] for i in range(40)]
dato('celdas sobrantes vacías', not any(f[..., 3].any() for f in F[37:]), '37-39')
F = F[:37]
A = [f[..., 3] > 0 for f in F]
borde = [i for i, a in enumerate(A) if a[0].any() or a[-1].any() or a[:, 0].any() or a[:, -1].any()]
dato('nada en los bordes', not borde, borde or 'ninguno')
caja = [(np.where(a.any(0))[0][[0, -1]], np.where(a.any(1))[0][[0, -1]]) for a in A]
margen = [min(c[0][0] for c in caja), min(c[1][0] for c in caja), 159 - max(c[0][1] for c in caja),
          159 - max(c[1][1] for c in caja)]
dato('margen mínimo izq/arr/der/aba', min(margen) >= 1, [int(m) for m in margen])
(x0, x1), (y0, y1) = caja[0]
dato('reposo: centro x cerca de 78', abs((x0 + x1) / 2 - 78) <= 3, f'{(x0 + x1) / 2} (x {x0}-{x1}, y {y0}-{y1})')
dato('apoyo y=150-155', 150 <= y1 <= 155, int(y1))
bases = {int(c[1][1]) for c in caja}
mal = [i for i, f in enumerate(F) if not np.array_equal(f[y1 - FILAS_BASE + 1:], F[0][y1 - FILAS_BASE + 1:])]
dato(f'base inmóvil (últimas {FILAS_BASE} filas)', not mal and len(bases) == 1, mal or f'y={bases}')
quietas = 0
while all(np.array_equal(f[LADO - 1 - quietas], F[0][LADO - 1 - quietas]) for f in F):
    quietas += 1
print(f'      filas inferiores idénticas en los 37: desde y={LADO - quietas}')


def dif(i, j):
    """Porcentaje de píxeles de la figura que cambian entre dos fotogramas."""
    return 100 * (F[i] != F[j]).any(-1).sum() / (A[i] | A[j]).sum()


ini = {k: c['inicio'] for k, c in clips.items()}
fin = {k: c['inicio'] + c['cantidad'] - 1 for k, c in clips.items()}
for nombre, i, j in (('idle[0] / parpadeo primero', 0, ini['parpadeo']), ('idle[0] / parpadeo último', 0, fin['parpadeo']),
                     ('idle[0] / cola primero', 0, ini['cola']), ('idle[0] / cola último', 0, fin['cola']),
                     ('amenaza último / siseo primero', fin['amenaza'], ini['siseo']),
                     ('amenaza último / siseo último', fin['amenaza'], fin['siseo']),
                     ('regreso último / idle[0]', fin['regreso'], 0)):
    dato('empalme ' + nombre, dif(i, j) < 12, f'{dif(i, j):.1f} %')
for k in clips:
    print(f'      cambio entre fotogramas de {k}:', ' '.join(f'{dif(i, i + 1):.0f}%' for i in range(ini[k], fin[k])))
n = clips['idle']['cantidad']
print(f'      cierre del bucle idle: {dif(n - 1, 0):.0f}%; altura de la corona en idle:', [int(caja[i][1][0]) for i in range(n)])

if len(sys.argv) > 2:
    with open(sys.argv[2], encoding='utf-8') as f:
        dato('JSON igual al de referencia', json.load(f) == datos, 'contenido comparado')

copias, tiempos = [], []
for _ in range(2):
    with tempfile.TemporaryDirectory() as t:
        t0 = time.time()
        subprocess.run([sys.executable, '-I', os.path.join(AQUI, 'generar_serpiente.py'), t], check=True, stdout=subprocess.DEVNULL)
        tiempos.append(round(time.time() - t0, 1))
        copias.append([leer(t, n) for n in NOMBRES])
dato('dos ejecuciones idénticas', copias[0] == copias[1], 'mismos bytes')
dato('la hoja comprobada es la del generador', copias[0] == [leer(CARPETA, n) for n in NOMBRES], 'mismos bytes')
dato('tiempo < 90 s', max(tiempos) < 90, tiempos)
print('TODO BIEN' if not fallos else f'FALLAN: {fallos}')
sys.exit(bool(fallos))
