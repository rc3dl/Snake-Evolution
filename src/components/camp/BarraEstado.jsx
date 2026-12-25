import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { formatNumber } from '@/game/format';
import { chestSlots } from '@/game/chests';
import { powerTotal } from '@/game/tree';

// Cabecera del campamento: monedas, título y progreso del jugador.
// Es solo lectura: recibe el guardado y muestra datos derivados.
export default function BarraEstado({ save }) {
  const cofres = chestSlots(save);
  const abiertos = save.chestsClaimed || [];
  const indiceSiguiente = cofres.findIndex((_, i) => !abiertos.includes(i));
  const metaCofre = indiceSiguiente >= 0 ? cofres[indiceSiguiente].level : null;
  const avance = metaCofre ? Math.min(1, save.maxLevel / metaCofre) : 1;

  return (
    <>
      <div className="pc-monedas" title="Monedas">
        <IconoPixel nombre="moneda" px={2} />
        <span className="pc-monedas-valor num">{formatNumber(save.coins)}</span>
        <span className="pc-solo-lectores">monedas</span>
      </div>

      <h1 className="pc-logo">
        <span className="pc-logo-nombre">Snake</span>
        <span className="pc-logo-sub">Evolution</span>
      </h1>

      <div className="pc-progreso">
        <div className="pc-dato" title="Nivel más alto alcanzado">
          <IconoPixel nombre="copa" px={2} />
          <span className="pc-dato-texto">
            Nivel máx. <b className="num">{save.maxLevel}</b>
          </span>
        </div>
        <div className="pc-dato" title="Poder total del árbol de habilidades">
          <IconoPixel nombre="poder" px={2} />
          <span className="pc-dato-texto">
            Poder <b className="num">{powerTotal(save)}</b>
          </span>
        </div>
        <div className="pc-cofre-meta">
          <div
            className="pc-barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(avance * 100)}
            aria-label="Progreso hacia el próximo cofre"
          >
            <div className="pc-barra-relleno" style={{ width: `${avance * 100}%` }} />
          </div>
          <span className="pc-barra-texto">
            {!metaCofre && 'Todos los cofres abiertos'}
            {metaCofre && (avance < 1 ? `Próximo cofre: nivel ${metaCofre}` : 'Cofre listo en Premios')}
          </span>
        </div>
      </div>
    </>
  );
}
