import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import rotulo from '@/assets/interfaz/rotulo.png';
import { formatNumber } from '@/game/format';
import { metaPrincipal } from '@/game/metas';
import BarraMeta from '@/components/ui/BarraMeta';

// Rótulo, monedas y la siguiente meta. Recibe el guardado y muestra datos
// derivados; tocar la meta abre su sección. Cada pieza ocupa su propia zona de la rejilla .pc.
export default function BarraEstado({ save, alIrAMeta }) {
  const meta = metaPrincipal(save);

  return (
    <>
      <h1 className="pc-logo">
        <img src={rotulo} width="126" height="34" alt="Snake: " />
        <span>Evolution</span>
      </h1>

      <div className="pc-monedas" title="Monedas">
        <IconoPixel nombre="moneda" px={2} />
        <span className="num">{formatNumber(save.coins)}</span>
        <span className="sr-only">monedas</span>
      </div>

      <div className="pc-progreso">
        <span className="pc-dato" title="Nivel más alto alcanzado">
          <IconoPixel nombre="copa" px={2} /> Nivel <b className="num">{save.maxLevel}</b>
        </span>
        {save.brasas.puesta > 0 && (
          <span className="pc-dato" title="Brasas encendidas">
            <IconoPixel nombre="brasa" px={2} /> <span className="sr-only">Brasa</span> <b className="num">{save.brasas.puesta}</b>
          </span>
        )}
        {meta && (
          <button type="button" className="pc-meta" onClick={() => alIrAMeta(meta.seccion)} aria-label={`Siguiente meta: ${meta.nombre}`}>
            <BarraMeta meta={meta} />
          </button>
        )}
      </div>
    </>
  );
}
