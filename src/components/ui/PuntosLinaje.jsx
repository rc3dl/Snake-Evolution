import React from 'react';
import IconoPixel from './IconoPixel';
import { LINAJES } from '@/game/linajes';

// Emblema del linaje y los puntos que lleva hacia el rango siguiente.
export default function PuntosLinaje({ familia, puntos, px = 1 }) {
  const { id, nombre, rangos } = LINAJES[familia];
  const [despertar, pleno] = rangos;
  const meta = puntos < despertar ? despertar : pleno;
  const desde = puntos < despertar ? 0 : despertar;
  return (
    <span className={`puntos-linaje puntos-linaje--${id}`} role="img" aria-label={`${nombre}: ${Math.min(puntos, meta)} de ${meta}`}>
      <IconoPixel nombre={`linaje-${id}`} px={px} />
      <span className="puntos-linaje-fila">
        {Array.from({ length: meta - desde }, (_, i) => <i key={i} className={puntos > desde + i ? 'lleno' : ''} />)}
      </span>
    </span>
  );
}
