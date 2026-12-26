import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { BRASAS, MONEDAS_POR_BRASA, brasaDisponible } from '@/game/brasas';

// Las cinco brasas: dificultad que se enciende a mano tras la primera victoria.
export default function Brasas({ save, onSet }) {
  const tope = brasaDisponible(save);
  const { puesta, superada } = save.brasas;
  return (
    <section className="brasas">
      <h3 className="section-title">Brasas</h3>
      <p className="ficha-descripcion">
        {tope
          ? 'Cada una suma una regla y un 10 % de monedas. Gana con la más alta para abrir la siguiente.'
          : 'Gana una partida para poder encenderlas: el juego se vuelve más exigente y paga más.'}
      </p>
      <div className="brasas-fila">
        {BRASAS.map((b, i) => {
          const n = i + 1;
          return (
            <button
              key={b.nombre}
              type="button"
              className={`brasa hueco ${n <= puesta ? 'hueco--vivo' : ''}`}
              disabled={n > tope}
              aria-pressed={n <= puesta}
              aria-label={`Brasa ${n}: ${b.nombre}. ${b.desc}`}
              onClick={() => onSet(n)}
            >
              <IconoPixel nombre={n > tope ? 'candado' : n <= puesta ? 'brasa' : 'brasa-apagada'} px={2} />
              <span className="num">{n}</span>
              {n <= superada && <i className="brasa-superada" />}
            </button>
          );
        })}
      </div>
      {puesta > 0 && (
        <ul className="brasas-reglas">
          {BRASAS.slice(0, puesta).map((b) => <li key={b.nombre}>{b.desc}</li>)}
          <li className="texto-aviso">Monedas +{Math.round(puesta * MONEDAS_POR_BRASA * 100)} %</li>
        </ul>
      )}
    </section>
  );
}
