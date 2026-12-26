import React, { useEffect, useRef, useState } from 'react';
import LoQueLlevas from '@/components/game/LoQueLlevas';
import { usePuertaToques } from '@/lib/toques';
import { formatNumber } from '@/game/format';

// Menú de pausa. Abandonar se confirma: es lo único de aquí que no tiene vuelta.
// «Seguir jugando» queda donde estaba «Abandonar», así un toque doble no abandona.
export default function Pausa({ snap, tactil, reto, alContinuar, alAbandonar }) {
  const [segura, setSegura] = useState(false);
  const puerta = usePuertaToques();
  const continuarRef = useRef(null);
  useEffect(() => {
    continuarRef.current?.focus({ preventScroll: true });
  }, [segura]);
  const monedas = Math.floor(snap.coins);

  return (
    <div className="overlay" {...puerta}>
      <div className="losa pausa animate-pop" role="dialog" aria-label="Pausa">
        <h2 className="titulo">{segura ? '¿Abandonar?' : 'Pausa'}</h2>
        {segura ? (
          <p>{reto ? 'El reto se queda sin superar.' : `La partida acaba aquí. Te llevas ${formatNumber(monedas)} ${monedas === 1 ? 'moneda' : 'monedas'}.`}</p>
        ) : (
          <>
            <p>Todo está detenido, también el derrumbe.</p>
            {snap.seed && <p className="texto-tenue">Semilla <span className="semilla">{snap.seed}</span></p>}
            <LoQueLlevas snap={snap} gestos={tactil} />
          </>
        )}
        {segura ? (
          <div className="pausa-botones">
            <button type="button" className="btn-ghost" onClick={alAbandonar}>Sí, abandonar</button>
            <button ref={continuarRef} type="button" className="btn-primary" onClick={alContinuar}>Seguir jugando</button>
          </div>
        ) : (
          <div className="pausa-botones">
            <button ref={continuarRef} type="button" className="btn-primary" onClick={alContinuar}>Continuar</button>
            <button type="button" className="btn-ghost" onClick={() => setSegura(true)}>Abandonar partida</button>
          </div>
        )}
      </div>
    </div>
  );
}
