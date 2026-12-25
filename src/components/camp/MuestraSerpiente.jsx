import React from 'react';
import { coloresDe } from '@/game/aspectos';

// Serpiente pequeña de cuatro segmentos con los colores de un aspecto.
export default function MuestraSerpiente({ aspecto }) {
  const c = coloresDe(aspecto);
  return (
    <svg width="64" height="24" viewBox="0 0 32 12" shapeRendering="crispEdges" aria-hidden="true" style={{ flex: '0 0 auto' }}>
      <rect x="1" y="4" width="26" height="6" fill={c.contorno} />
      <rect x="2" y="5" width="4" height="4" fill={c.cola} />
      <rect x="7" y="5" width="6" height="4" fill={c.cuerpo} />
      <rect x="9" y="6" width="2" height="2" fill={c.brillo} />
      <rect x="14" y="5" width="6" height="4" fill={c.cuerpo} />
      <rect x="16" y="6" width="2" height="2" fill={c.brillo} />
      <rect x="21" y="2" width="10" height="10" fill={c.contorno} />
      <rect x="22" y="3" width="8" height="8" fill={c.cabeza} />
      <rect x="26" y="4" width="3" height="3" fill="#ffffff" />
      <rect x="27" y="5" width="1" height="1" fill="#0b0819" />
    </svg>
  );
}
