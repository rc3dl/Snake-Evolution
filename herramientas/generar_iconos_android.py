#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera los recursos gráficos de Android a partir de la serpiente guardián.

Escribe en `recursos-android/res/` (que `scripts/configurar-android.cjs` copia
dentro del proyecto Android después de `cap add android`):

  mipmap-*/ic_launcher.png            icono clásico (48 dp)
  mipmap-*/ic_launcher_round.png      icono redondo
  mipmap-*/ic_launcher_foreground.png primer plano del icono adaptable (108 dp)
  values/ic_launcher_background.xml   color de fondo del icono adaptable
  drawable/splash.png                 pantalla de arranque (color liso: evita
                                      el parpadeo blanco y no deforma el arte)

La serpiente se escala con vecino más cercano (píxeles nítidos).
Uso:  python3 herramientas/generar_iconos_android.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(RAIZ, 'src', 'assets', 'sprites')
SALIDA = os.path.join(RAIZ, 'recursos-android', 'res')
FONDO = (7, 5, 15)            # #07050f, el mismo de la app
FONDO_ICONO = (18, 9, 31)     # un poco más claro para que el icono destaque
DENSIDADES = {'mdpi': 1.0, 'hdpi': 1.5, 'xhdpi': 2.0, 'xxhdpi': 3.0, 'xxxhdpi': 4.0}


def fotograma_serpiente():
    """Recorta la pose de amenaza (cabeza alta, ojos brillantes) de la hoja."""
    meta = json.load(open(os.path.join(SPRITES, 'serpiente-guardian.json'), encoding='utf-8'))
    hoja = Image.open(os.path.join(SPRITES, 'serpiente-guardian.png')).convert('RGBA')
    clip = meta['clips']['amenaza']
    f = clip['inicio'] + clip['cantidad'] - 1
    w, h, cols = meta['ancho'], meta['alto'], meta['columnas']
    cuadro = hoja.crop(((f % cols) * w, (f // cols) * h, (f % cols) * w + w, (f // cols) * h + h))
    return cuadro.crop(cuadro.getbbox())


def serpiente_en(lado, ocupacion):
    """Serpiente escalada a un múltiplo entero, centrada y ocupando `ocupacion` del lado."""
    s = fotograma_serpiente()
    k = max(1, int(lado * ocupacion // max(s.size)))
    s = s.resize((s.size[0] * k, s.size[1] * k), Image.NEAREST)
    lienzo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    lienzo.alpha_composite(s, ((lado - s.size[0]) // 2, (lado - s.size[1]) // 2 + lado // 40))
    return lienzo


def icono_clasico(lado, redondo):
    base = Image.new('RGBA', (lado, lado), (*FONDO_ICONO, 255))
    d = ImageDraw.Draw(base)
    borde = max(1, lado // 32)
    d.rectangle([0, 0, lado - 1, lado - 1], outline=(255, 200, 87, 255), width=borde)
    base.alpha_composite(serpiente_en(lado, 0.78))
    if redondo:
        mascara = Image.new('L', (lado, lado), 0)
        ImageDraw.Draw(mascara).ellipse([0, 0, lado - 1, lado - 1], fill=255)
        base.putalpha(mascara)
    return base


def guardar(imagen, ruta):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    imagen.save(ruta, optimize=True)


def main():
    for nombre, factor in DENSIDADES.items():
        carpeta = os.path.join(SALIDA, f'mipmap-{nombre}')
        clasico = int(round(48 * factor))
        adaptable = int(round(108 * factor))
        guardar(icono_clasico(clasico, False), os.path.join(carpeta, 'ic_launcher.png'))
        guardar(icono_clasico(clasico, True), os.path.join(carpeta, 'ic_launcher_round.png'))
        # Zona segura del icono adaptable: el 66 % central.
        guardar(serpiente_en(adaptable, 0.66), os.path.join(carpeta, 'ic_launcher_foreground.png'))

    os.makedirs(os.path.join(SALIDA, 'values'), exist_ok=True)
    color = '#%02x%02x%02x' % FONDO_ICONO
    with open(os.path.join(SALIDA, 'values', 'ic_launcher_background.xml'), 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                f'    <color name="ic_launcher_background">{color}</color>\n</resources>\n')

    # Pantalla de arranque: un píxel del color de fondo (se estira sin deformar nada).
    guardar(Image.new('RGBA', (1, 1), (*FONDO, 255)), os.path.join(SALIDA, 'drawable', 'splash.png'))
    print('Recursos de Android generados en', SALIDA)


if __name__ == '__main__':
    main()
