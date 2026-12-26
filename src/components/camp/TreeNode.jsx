import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { iconoNodo } from '@/game/tree';
import { formatNumber } from '@/game/format';

export const COLOR_RAMA = {
  valor: '#f0b541',
  control: '#e6d7ac',
  movimiento: '#7fc4cf',
  supervivencia: '#7ccf6a',
  fortuna: '#f07f4a',
  comercio: '#c98a4a',
};

// Nodo del árbol: una losa con su dibujo. Encendida si es tuya; con precio si se
// puede comprar; apagada si aún no se ha descubierto.
export default function TreeNode({ node, vis, level, cost, selected, buyable, x, y, onSelect }) {
  if (vis === 'hidden') return null;
  const max = node.kind === 'stat' ? node.max : 1;
  const nombre = vis === 'next' ? 'Nodo oculto' : node.name;

  return (
    <button
      type="button"
      className={`nodo nodo--${vis} ${buyable ? 'nodo--alcanza' : ''} ${selected ? 'nodo--elegido' : ''}`}
      style={{ left: `${x}%`, top: `${y}%`, '--rama': COLOR_RAMA[node.branch] || '#f1e4c3' }}
      onClick={() => onSelect(node.id)}
      aria-label={nombre}
      aria-pressed={selected}
    >
      <span className="nodo-losa">
        <IconoPixel nombre={vis === 'next' ? 'nodo-oculto' : iconoNodo(node)} px={2} />
        {node.kind === 'stat' && level > 0 && <span className="nodo-nivel num">{level}/{max}</span>}
      </span>
      {vis !== 'next' && <span className="nodo-nombre">{node.name}</span>}
      {vis !== 'next' && level < max && node.kind !== 'root' && (
        <span className="nodo-precio num">
          {formatNumber(cost)}
        </span>
      )}
    </button>
  );
}
