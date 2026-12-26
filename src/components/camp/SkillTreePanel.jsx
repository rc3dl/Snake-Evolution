import React, { useEffect, useRef, useState } from 'react';
import { BRANCHES, TREE, canBuy, costOf, nodeLevel, recommendNode, visibility } from '@/game/tree';
import IconoPixel from '@/components/ui/IconoPixel';
import TreeNode, { COLOR_RAMA } from './TreeNode';
import NodeDetail from './NodeDetail';

// Píxeles entre nodos vecinos. Si no caben, el muro se desplaza.
const ALTO_FILA = 116;
const ANCHO_COLUMNA = 100;

// En el teléfono las ramas se eligen por su dibujo; el nombre queda en la nota.
const ICONO_RAMA = {
  valor: 'nodo-valorBase',
  control: 'nodo-margen',
  movimiento: 'nodo-pasoTranquilo',
  supervivencia: 'nodo-cimientos',
  fortuna: 'nodo-suerteCofre',
  comercio: 'carta-pacto',
};

// Árbol tallado en el muro: raíz abajo y una rama visible cada vez. Los canales
// se encienden con el color de la rama según se compran los nodos.
export default function SkillTreePanel({ save, onBuy }) {
  const rec = recommendNode(save);
  const [branch, setBranch] = useState(() => (rec && rec.branch ? rec.branch : 'valor'));
  const [selectedId, setSelectedId] = useState(() => (rec ? rec.id : 'valorBase'));

  const visible = TREE.filter((n) => (!n.branch || n.branch === branch) && visibility(save, n) !== 'hidden');
  const rows = visible.map((n) => n.row);
  // Las columnas salen de la rama entera: comprar un nodo no mueve los demás.
  const deRama = TREE.filter((n) => !n.branch || n.branch === branch).map((n) => n.col);
  const minCol = Math.min(...deRama);
  const maxCol = Math.max(...deRama);
  const minRow = Math.min(...rows);
  const maxRow = Math.max(...rows);
  const center = (minCol + maxCol) / 2;
  const half = Math.max(1, (maxCol - minCol) / 2);
  const rowSpan = Math.max(1, maxRow - minRow);

  const xOf = (col) => 50 + ((col - center) / half) * 40;
  // De abajo arriba, con sitio para el nombre y el precio bajo cada losa.
  const alto = Math.max(rowSpan + 1, 3.4) * ALTO_FILA;
  const yOf = (row) => 100 - ((row - minRow) * ALTO_FILA + 82) / (alto / 100);

  // Al abrir y al cambiar de rama se ve el nodo elegido, o la raíz si no está aquí.
  const muro = useRef(null);
  useEffect(() => {
    const el = muro.current;
    const nodo = el.querySelector('.nodo--elegido');
    el.scrollTop = nodo ? nodo.offsetTop - el.clientHeight / 2 : el.scrollHeight;
    el.scrollLeft = (nodo ? nodo.offsetLeft : el.scrollWidth / 2) - el.clientWidth / 2;
  }, [branch]);

  const selected = TREE.find((n) => n.id === selectedId) || null;
  const ordered = [...visible].sort((a, b) => a.row - b.row || a.col - b.col);

  // Un canal por nodo: sube del padre, gira en escuadra y llega al hijo. Los
  // encendidos van al final para que ninguno apagado los tape.
  const canales = visible
    .map((node) => {
      const parent = node.parent && visible.find((n) => n.id === node.parent);
      const vis = visibility(save, node);
      if (!parent) return null;
      const medio = yOf(parent.row) - 40 / (alto / 100); // justo sobre el padre: no tapa nombres
      return {
        id: node.id,
        puntos: `${xOf(parent.col)},${yOf(parent.row)} ${xOf(parent.col)},${medio} ${xOf(node.col)},${medio} ${xOf(node.col)},${yOf(node.row)}`,
        color: vis === 'owned' ? COLOR_RAMA[node.branch] || '#f1e4c3' : null,
      };
    })
    .filter(Boolean)
    .sort((a, b) => Boolean(a.color) - Boolean(b.color));

  return (
    <div className="arbol">
      <div className="arbol-ramas">
        {BRANCHES.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`opcion ${branch === b.id ? 'opcion--marcada' : ''}`}
            aria-pressed={branch === b.id}
            aria-label={b.name}
            onClick={() => setBranch(b.id)}
            title={b.hint}
          >
            <IconoPixel nombre={ICONO_RAMA[b.id]} px={1} />
            <span>{b.name}</span>
          </button>
        ))}
      </div>

      <div className="arbol-muro hueco" ref={muro}>
        <div className="arbol-lienzo" style={{ height: alto, minWidth: (maxCol - minCol + 1) * ANCHO_COLUMNA }}>
          <svg className="arbol-canales" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {canales.map(({ id, puntos, color }) => (
              <g key={id} fill="none" shapeRendering="crispEdges">
                <polyline points={puntos} stroke="#05090a" strokeWidth="12" vectorEffect="non-scaling-stroke" />
                <polyline points={puntos} stroke={color || '#2a3538'} strokeWidth={color ? 6 : 4} vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
          {ordered.map((node) => (
            <TreeNode
              key={node.id}
              node={node}
              vis={visibility(save, node)}
              level={nodeLevel(save, node.id)}
              cost={costOf(save, node)}
              buyable={canBuy(save, node)}
              selected={node.id === selectedId}
              x={xOf(node.col)}
              y={yOf(node.row)}
              onSelect={setSelectedId}
            />
          ))}
        </div>
      </div>

      <NodeDetail save={save} node={selected} onBuy={onBuy} />
    </div>
  );
}
