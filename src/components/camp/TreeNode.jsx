import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { iconoNodo } from '@/game/tree';

// Nodo del árbol: círculo redondeado con icono, estado y coste.
export default function TreeNode({ node, vis, level, cost, selected, x, y, onSelect }) {
  if (vis === 'hidden') return null;

  const branch = vis === 'owned' ? `b-${node.branch || 'raiz'}` : '';
  const state = vis === 'owned' ? 'tnode-owned' : vis === 'next' ? 'tnode-next' : 'tnode-available';
  const max = node.kind === 'stat' ? node.max : 1;
  const showCost = vis === 'available' && level < max;

  return (
    <button
      type="button"
      className={`tnode ${state} ${branch} ${selected ? 'tnode-selected' : ''}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      onClick={() => onSelect(node.id)}
      title={node.name}
    >
      <IconoPixel nombre={vis === 'next' ? 'nodo-oculto' : iconoNodo(node)} px={2} />

      {node.kind === 'stat' && level > 0 && (
        <span className="tnode-dots">
          {Array.from({ length: level }).map((_, i) => (
            <i key={i} />
          ))}
        </span>
      )}

      {showCost && <span className="tnode-cost num">{cost}</span>}
      {vis !== 'next' && <span className="tnode-label">{node.name}</span>}
    </button>
  );
}
