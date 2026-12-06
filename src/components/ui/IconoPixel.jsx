import React from 'react';
import { ICONOS, PALETA, TAM_ICONO } from './iconosPixel';

// Dibuja un icono pixel art (ver iconosPixel.js) como SVG nítido.
// Une los píxeles contiguos de cada fila en un solo rectángulo para
// mantener el SVG pequeño.
//
// Props:
//  - nombre: clave de ICONOS ('arbol', 'tienda', 'equipo', ...).
//  - px: tamaño en pantalla de cada píxel del icono (por defecto 3).
//  - className: clases opcionales.
export default function IconoPixel({ nombre, px = 3, className }) {
  const filas = ICONOS[nombre];
  if (!filas) return null;

  const rectangulos = [];
  filas.forEach((fila, y) => {
    let x = 0;
    while (x < fila.length) {
      const letra = fila[x];
      let fin = x + 1;
      while (fin < fila.length && fila[fin] === letra) fin += 1;
      if (PALETA[letra]) {
        rectangulos.push(
          <rect key={`${x}-${y}`} x={x} y={y} width={fin - x} height={1} fill={PALETA[letra]} />,
        );
      }
      x = fin;
    }
  });

  return (
    <svg
      className={className}
      width={TAM_ICONO * px}
      height={TAM_ICONO * px}
      viewBox={`0 0 ${TAM_ICONO} ${TAM_ICONO}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rectangulos}
    </svg>
  );
}
