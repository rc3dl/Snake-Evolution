import React, { memo } from 'react';
import { coloresDe } from '@/game/aspectos';

const C = 8; // unidades por casilla

// El tamaño que pide el nivel, dibujado como la propia serpiente: cada casilla
// es un segmento y al final espera la trampilla. En el margen baja en zigzag;
// en el teléfono (`enLinea`) es una tira, o dos cuando el nivel pide mucho cuerpo.
function MedidorCuerpo({ largo, meta, abierta, aspecto, enLinea = false, columnas = 10 }) {
  const casillas = Math.max(1, meta);
  const cols = enLinea ? Math.ceil((casillas + 1) / (casillas > 34 ? 2 : 1)) : columnas;
  const filas = Math.ceil((casillas + 1) / cols);
  const llenas = Math.min(largo, casillas);
  const color = coloresDe(aspecto);

  const lugar = (i) => {
    const fila = Math.floor(i / cols);
    const col = i % cols;
    return { x: (fila % 2 ? cols - 1 - col : col) * C, y: fila * C };
  };
  // Rectángulo que une el centro de dos casillas vecinas.
  const tramo = (i, grosor) => {
    const a = lugar(i);
    const b = lugar(Math.max(0, i - 1));
    const m = (C - grosor) / 2;
    return { x: Math.min(a.x, b.x) + m, y: Math.min(a.y, b.y) + m, width: Math.abs(a.x - b.x) + grosor, height: Math.abs(a.y - b.y) + grosor };
  };

  const indices = Array.from({ length: casillas }, (_, i) => i);
  const cabeza = lugar(llenas - 1);
  const haciaAtras = Math.floor((llenas - 1) / cols) % 2 === 1;
  const salida = lugar(casillas);

  return (
    <svg
      className="medidor"
      viewBox={`0 0 ${cols * C} ${filas * C}`}
      style={{ maxWidth: enLinea ? cols * 22 : undefined }}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Cuerpo: ${largo} de ${meta} segmentos`}
    >
      {indices.slice(llenas).map((i) => {
        const p = lugar(i);
        return <rect key={i} x={p.x + 3} y={p.y + 3} width="2" height="2" fill="#5b6b6c" />;
      })}
      {indices.slice(0, llenas).map((i) => <rect key={`c${i}`} {...tramo(i, 7)} fill={color.contorno} />)}
      {indices.slice(0, llenas).map((i) => <rect key={`d${i}`} {...tramo(i, 5)} fill={color.cuerpo} />)}
      {indices.slice(1, llenas - 1).filter((i) => i % 2).map((i) => {
        const p = lugar(i);
        return (
          <g key={`r${i}`} fill={color.rombo}>
            <rect x={p.x + 3} y={p.y + 2} width="2" height="4" />
            <rect x={p.x + 2} y={p.y + 3} width="4" height="2" />
          </g>
        );
      })}
      <g transform={`translate(${cabeza.x} ${cabeza.y})${haciaAtras ? ` translate(${C} 0) scale(-1 1)` : ''}`}>
        <rect width={C} height={C} fill={color.contorno} />
        <rect x="1" y="1" width="6" height="6" fill={color.cabeza} />
        <rect x="4" y="2" width="2" height="2" fill="#fff6da" />
        <rect x="5" y="2" width="1" height="2" fill="#0b1113" />
      </g>
      <g transform={`translate(${salida.x} ${salida.y})`} opacity={abierta ? 1 : 0.45}>
        <rect x="1" y="1" width="6" height="6" fill="#7b4bd8" />
        <rect x="2" y="2" width="4" height="4" fill={abierta ? '#d9c2ff' : '#2a1c44'} />
        <rect x="3" y="3" width="2" height="2" fill={abierta ? '#ffffff' : '#0b1113'} />
      </g>
    </svg>
  );
}

export default memo(MedidorCuerpo);
