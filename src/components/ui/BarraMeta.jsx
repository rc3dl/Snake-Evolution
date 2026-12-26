import React from 'react';
import IconoPixel from './IconoPixel';
import { formatNumber } from '@/game/format';

// Una meta con su avance. `antes` (informe) enseña qué parte es de esta partida.
export default function BarraMeta({ meta, children = null }) {
  const parte = (n) => `${Math.round((100 * n) / meta.meta)}%`;
  const antes = meta.antes ?? meta.hay;
  return (
    <div className={`meta ${meta.lista ? 'meta--lista' : ''}`}>
      <IconoPixel nombre={meta.icono} px={2} />
      <span className="meta-texto">
        <span className="meta-cabecera">
          <span className="meta-nombre">{meta.nombre}</span>
          <span className="num">{meta.lista && !children ? (['nodo', 'obra'].includes(meta.clase) ? 'Comprar' : 'Cobrar') : `${formatNumber(meta.hay)}/${formatNumber(meta.meta)}`}</span>
        </span>
        <span className="meta-barra" aria-hidden="true">
          <i style={{ width: parte(antes) }} />
          {meta.hay > antes && <i className="nuevo" style={{ width: parte(meta.hay - antes) }} />}
        </span>
        <span className="meta-desc">{meta.desc}</span>
      </span>
      {children}
    </div>
  );
}
