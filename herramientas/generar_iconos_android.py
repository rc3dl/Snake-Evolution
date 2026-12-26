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

Uso:  python3 herramientas/generar_iconos_android.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(RAIZ, 'src', 'assets', 'sprites')
SALIDA = os.path.join(RAIZ, 'recursos-android', 'res')
FONDO = (11, 17, 19)          # #0b1113, el mismo de la app
FONDO_ICONO = (30, 66, 70)    # piedra iluminada: destaca sobre fondos claros y oscuros
VENTANA = 156                 # píxeles de la serpiente que caben en los 108 dp
CENTRO_CABEZA = (76, 45)      # dentro del fotograma recortado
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


def retrato(lado):
    """Cabeza y capucha a lienzo completo; el cuerpo se pierde por abajo.

    El icono adaptable mide 108 dp y el teléfono enseña los 72 centrales, así que
    la cabeza cabe en ese centro con cualquier forma de máscara.
    """
    s = fotograma_serpiente()
    ventana = Image.new('RGBA', (VENTANA, VENTANA), (0, 0, 0, 0))
    x, y = CENTRO_CABEZA
    ventana.paste(s, (VENTANA // 2 - x, VENTANA // 2 - y))
    # Se amplía con píxeles nítidos y solo después se ajusta al tamaño de cada pantalla.
    grande = ventana.resize((VENTANA * 6, VENTANA * 6), Image.NEAREST)
    return grande.resize((lado, lado), Image.BOX)


def icono_clasico(lado, redondo):
    completo = round(lado * 108 / 72)
    base = Image.new('RGBA', (completo, completo), (*FONDO_ICONO, 255))
    base.alpha_composite(retrato(completo))
    margen = (completo - lado) // 2
    base = base.crop((margen, margen, margen + lado, margen + lado))
    mascara = Image.new('L', (lado * 4, lado * 4), 0)
    d = ImageDraw.Draw(mascara)
    if redondo:
        d.ellipse([0, 0, lado * 4 - 1, lado * 4 - 1], fill=255)
    else:
        d.rounded_rectangle([0, 0, lado * 4 - 1, lado * 4 - 1], radius=lado * 4 // 6, fill=255)
    base.putalpha(mascara.resize((lado, lado), Image.BOX))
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
        guardar(retrato(adaptable), os.path.join(carpeta, 'ic_launcher_foreground.png'))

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
