import React, { useEffect, useRef } from 'react';
import { criaturaDe } from '@/game/serpiente/criaturas/index.js';
import { dibujarSerpiente } from '@/game/serpiente/serpientePixel.js';

const CELDAS = [3, 2, 1, 0].map((x) => ({ x, y: 0 }));

// La criatura de verdad, con el mismo dibujo de la partida, a escala entera.
export default function MuestraSerpiente({ aspecto, escala = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const b = ref.current.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, 72, 32);
    b.translate(0, 8);
    dibujarSerpiente(b, { criatura: criaturaDe(aspecto), celdas: CELDAS, t: 1, dir: { x: 1, y: 0 } });
  }, [aspecto]);
  return (
    <canvas
      ref={ref}
      width="72"
      height="32"
      aria-hidden="true"
      style={{ flex: '0 0 auto', width: 72 * escala, height: 32 * escala, imageRendering: 'pixelated' }}
    />
  );
}
