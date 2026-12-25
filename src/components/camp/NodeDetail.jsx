import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { BRANCHES, canBuy, costOf, effectPreview, isAvailable, iconoNodo, isMaxed, nodeLevel, nodeMax, parentOf, visibility } from '@/game/tree';
import { formatNumber } from '@/game/format';

const BRANCH_COLOR = {
  valor: '#ffc857',
  control: '#9a6bff',
  movimiento: '#5ad1e6',
  supervivencia: '#4ad66d',
  fortuna: '#e4572e',
  comercio: '#c8892b',
};

// Panel de detalle del nodo seleccionado, dentro de la misma pantalla.
export default function NodeDetail({ save, node, onBuy }) {
  if (!node) {
    return (
      <div className="node-panel">
        <div className="section-title">Detalle</div>
        <p className="font-body text-[0.78rem] leading-snug text-dim">
          Pulsa un nodo del árbol para ver su efecto, su coste y el antes y después.
        </p>
      </div>
    );
  }

  const vis = visibility(save, node);
  const level = nodeLevel(save, node.id);
  const max = nodeMax(node);
  const cost = costOf(save, node);
  const parent = parentOf(node);
  const branch = BRANCHES.find((b) => b.id === node.branch);
  const { before, after } = effectPreview(save, node);
  const maxed = isMaxed(save, node);
  const unlocked = isAvailable(save, node);
  const buyable = canBuy(save, node);
  const hidden = vis === 'next';

  return (
    <div className="node-panel">
      <div className="section-title">Detalle</div>

      <div className="flex items-center gap-2">
        <span className="node-icon"><IconoPixel nombre={hidden ? 'nodo-oculto' : iconoNodo(node)} px={2} /></span>
        <div className="min-w-0">
          <div className="font-heading text-[0.52rem] leading-relaxed text-ink">
            {hidden ? 'Nodo oculto' : node.name}
          </div>
          <div
            className="node-branch"
            style={{ color: branch ? BRANCH_COLOR[branch.id] : '#b9aec9' }}
          >
            {branch ? branch.name : 'Raíz'}
          </div>
        </div>
      </div>

      <p className="font-body text-[0.78rem] leading-snug text-ink/80">
        {hidden ? 'Compra el nodo anterior de esta rama para descubrirlo.' : node.desc}
      </p>

      {!hidden && (
        <>
          <div className="mt-1 border-2 border-[#2b2350] bg-[#0b0819] px-2 py-1.5">
            <div className="node-before font-body text-[0.78rem]">{before || '—'}</div>
            {!maxed && (
              <>
                <div className="font-body text-[0.7rem] text-dim">Al mejorar:</div>
                <div className="node-after font-body text-[0.78rem] font-bold">{after}</div>
              </>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between font-body text-[0.75rem] text-dim">
            <span>
              {node.kind === 'root' ? 'raíz' : node.kind === 'card' ? (level ? 'desbloqueada' : 'bloqueada') : `nivel ${level}/${max}`}
            </span>
            {!maxed && <span className="num text-gold">{formatNumber(cost)}</span>}
          </div>

          {node.kind === 'root' ? (
            <div className="font-body text-[0.72rem] text-dim/80">De aquí salen las seis ramas.</div>
          ) : maxed ? (
            <div className="font-heading text-[0.5rem] text-jade">Completado</div>
          ) : (
            <button type="button" className="btn-primary btn-sm w-full" disabled={!buyable} onClick={() => onBuy(node.id)}>
              {unlocked ? (level ? 'Mejorar' : 'Comprar') : `Requiere ${parent ? parent.name : 'el nodo anterior'}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
