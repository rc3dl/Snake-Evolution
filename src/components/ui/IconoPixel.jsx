import React, { memo } from 'react';
import { ICONOS, PALETA } from './iconosPixel';
import { ICONOS_JUEGO, PALETA_JUEGO } from './iconosJuego';

// Dibuja un icono pixel art como SVG nítido. Los iconos del campamento están en
// iconosPixel.js (14×14) y los del juego (cartas, árbol, reliquias…) en
// iconosJuego.js (16×16).
// Une los píxeles contiguos de cada fila en un solo rectángulo para mantener el
// SVG pequeño.
//
// Props:
//  - nombre: clave del icono ('arbol', 'carta-escamas', 'reliquia-reloj'…).
//  - px: tamaño en pantalla de cada píxel (usa enteros: así no se deforma).
//  - className: clases opcionales.
function IconoPixel({ nombre, px = 3, className }) {
  const filas = ICONOS_JUEGO[nombre] || ICONOS[nombre];
  if (!filas) return null;
  const paleta = ICONOS_JUEGO[nombre] ? PALETA_JUEGO : PALETA;
  const lado = filas.length;

  const rectangulos = [];
  filas.forEach((fila, y) => {
    let x = 0;
    while (x < fila.length) {
      const letra = fila[x];
      let fin = x + 1;
      while (fin < fila.length && fila[fin] === letra) fin += 1;
      if (paleta[letra]) {
        rectangulos.push(<rect key={`${x}-${y}`} x={x} y={y} width={fin - x} height={1} fill={paleta[letra]} />);
      }
      x = fin;
    }
  });

  return (
    <svg
      className={className}
      width={lado * px}
      height={lado * px}
      viewBox={`0 0 ${lado} ${lado}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      style={{ flex: '0 0 auto' }}
    >
      {rectangulos}
    </svg>
  );
}

export default memo(IconoPixel);
