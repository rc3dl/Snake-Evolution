import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import rotulo from '@/assets/interfaz/rotulo.png';
import { formatNumber } from '@/game/format';
import { chestSlots } from '@/game/chests';
import { powerTotal } from '@/game/tree';

// Rótulo, monedas y progreso del jugador. Es solo lectura: recibe el guardado y
// muestra datos derivados. Cada pieza ocupa su propia zona de la rejilla .pc.
export default function BarraEstado({ save }) {
  const cofres = chestSlots(save);
  const abiertos = save.chestsClaimed || [];
  const indiceSiguiente = cofres.findIndex((_, i) => !abiertos.includes(i));
  const metaCofre = indiceSiguiente >= 0 ? cofres[indiceSiguiente].level : null;
  const avance = metaCofre ? Math.min(1, save.maxLevel / metaCofre) : 1;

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
        <span className="pc-dato" title="Poder total del árbol de habilidades">
          <IconoPixel nombre="poder" px={2} /> Poder <b className="num">{powerTotal(save)}</b>
        </span>
        <div className="pc-cofre">
          <span>
            {!metaCofre && 'Todos los cofres abiertos'}
            {metaCofre && (avance < 1 ? `Próximo cofre en el nivel ${metaCofre}` : 'Tienes un cofre listo en Premios')}
          </span>
          <div
            className="barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(avance * 100)}
            aria-label="Progreso hacia el próximo cofre"
          >
            <i style={{ transform: `scaleX(${avance})` }} />
          </div>
        </div>
      </div>
    </>
  );
}
