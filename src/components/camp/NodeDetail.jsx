import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { BRANCHES, canBuy, costOf, effectPreview, isAvailable, iconoNodo, isMaxed, nodeLevel, nodeMax, parentOf, visibility } from '@/game/tree';
import { formatNumber } from '@/game/format';

// Nota de pergamino con el nodo elegido: qué hace, qué cambia y cuánto cuesta.
export default function NodeDetail({ save, node, onBuy }) {
  if (!node) return <div className="pergamino nota"><p>Toca una losa del árbol para ver qué hace.</p></div>;

  const level = nodeLevel(save, node.id);
  const max = nodeMax(node);
  const cost = costOf(save, node);
  const parent = parentOf(node);
  const branch = BRANCHES.find((b) => b.id === node.branch);
  const { before, after } = effectPreview(save, node);
  const maxed = isMaxed(save, node);
  const hidden = visibility(save, node) === 'next';
  const falta = cost - save.coins;

  let boton = level ? `Mejorar por ${formatNumber(cost)}` : `Comprar por ${formatNumber(cost)}`;
  if (!isAvailable(save, node)) boton = `Antes: ${parent ? parent.name : 'el nodo anterior'}`;
  else if (falta > 0) boton = `Te faltan ${formatNumber(falta)}`;

  return (
    <div className="pergamino nota">
      <div className="nota-cabecera">
        <IconoPixel nombre={hidden ? 'nodo-oculto' : iconoNodo(node)} px={3} />
        <div>
          <h3 className="section-title">{hidden ? 'Nodo oculto' : node.name}</h3>
          <p className="nota-rama">
            {branch ? branch.name : 'Raíz'}
            {!hidden && node.kind === 'stat' && `, nivel ${level} de ${max}`}
          </p>
        </div>
      </div>

      <p className={node.kind === 'stat' && !hidden ? 'nota-desc' : ''}>{hidden ? 'Compra el nodo anterior de esta rama para descubrirlo.' : node.desc}</p>

      {!hidden && (
        <>
          {(before || !maxed) && (
            <dl className="nota-cambio">
              {before && <div><dt>Ahora</dt><dd>{before}</dd></div>}
              {!maxed && after && <div><dt>Después</dt><dd>{after}</dd></div>}
            </dl>
          )}
          {node.kind === 'root' && <p className="nota-pie">De aquí salen las seis ramas.</p>}
          {node.kind !== 'root' && maxed && <p className="nota-pie">Completado</p>}
          {node.kind !== 'root' && !maxed && (
            <button type="button" className="btn-primary nota-pie" disabled={!canBuy(save, node)} onClick={() => onBuy(node.id)}>
              {boton}
            </button>
          )}
        </>
      )}
    </div>
  );
}
