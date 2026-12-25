import React from 'react';
import { formatNumber } from '@/game/format';
import { chestSlots, monedasPremio, pickRelic } from '@/game/chests';
import { HITOS, hitoListo, progresoHito } from '@/game/hitos';
import { RELICS } from '@/game/config';
import FichaObjeto from './FichaObjeto';

// Premios: cofres (por nivel alcanzado) e hitos (por objetivos permanentes).
// Entre los dos se consiguen las ocho reliquias.
export default function ChestSlots({ save, onClaim, onClaimMilestone }) {
  const abiertos = save.chestsClaimed || [];
  const reliquiaCofre = pickRelic(save);

  return (
    <div className="fichas-columnas">
      <section className="fichas">
        <h3 className="section-title">Cofres</h3>
        {chestSlots(save).map((cofre, i) => {
          const abierto = abiertos.includes(i);
          const listo = !abierto && save.maxLevel >= cofre.level;
          return (
            <FichaObjeto
              key={cofre.level}
              icono={`cofre-${abierto ? 'abierto' : listo ? 'listo' : 'cerrado'}`}
              nombre={`Cofre del nivel ${cofre.level}`}
              descripcion={`${formatNumber(monedasPremio(save, cofre.coins))} monedas${
                !abierto && reliquiaCofre ? ' y una reliquia' : ''
              }`}
            >
              {listo ? (
                <button type="button" className="btn-buy" onClick={() => onClaim(i)}>Abrir</button>
              ) : (
                <span className="ficha-estado">{abierto ? 'Abierto' : `Llega al ${cofre.level}`}</span>
              )}
            </FichaObjeto>
          );
        })}
      </section>

      <section className="fichas">
        <h3 className="section-title">Hitos</h3>
        {HITOS.map((hito) => {
          const cobrado = (save.hitos || []).includes(hito.id);
          const progreso = progresoHito(save, hito);
          return (
            <FichaObjeto
              key={hito.id}
              icono={cobrado ? `reliquia-${hito.reliquia}` : hitoListo(save, hito) ? 'hito-logrado' : 'hito'}
              nombre={hito.nombre}
              descripcion={`${hito.desc}${hito.id === 'porLosPelos' ? ` (${hito.meta} veces)` : ''}. Premio: ${
                RELICS[hito.reliquia].name
              } y ${formatNumber(monedasPremio(save, hito.monedas))} monedas.`}
            >
              {hitoListo(save, hito) ? (
                <button type="button" className="btn-buy" onClick={() => onClaimMilestone(hito.id)}>Cobrar</button>
              ) : (
                <span className="ficha-estado num">{cobrado ? 'Hecho' : `${progreso}/${hito.meta}`}</span>
              )}
            </FichaObjeto>
          );
        })}
      </section>
    </div>
  );
}
