import React from 'react';
import { CONFIG } from '@/game/config';

// El peligro del nivel: cuánto falta para el próximo avance y cuánto tablero ha
// caído ya. Una muesca por fila; la siguiente parpadea cuando está a punto.
export default function Derrumbe({ hazard: h, breve = false }) {
  if (!h) {
    return <p className="derrumbe derrumbe--calma">Sala de descanso. Aquí no hay derrumbe.</p>;
  }
  const segundos = Math.max(0, Math.ceil(h.remaining / CONFIG.hazard.refTps));
  const urgente = h.warning && !h.frozen;
  const nombre = h.label.charAt(0).toUpperCase() + h.label.slice(1).toLowerCase();

  return (
    <div className={`derrumbe ${urgente ? 'derrumbe--urgente' : ''}`}>
      <div className="derrumbe-cabecera">
        <span>{nombre}</span>
        {h.reduction > 0 && !breve && <span className="texto-tenue">{Math.round(h.reduction * 100)} % más lento</span>}
        <span className="derrumbe-tiempo num">{h.frozen ? 'Detenido' : `${segundos} s`}</span>
      </div>
      <div className="derrumbe-filas" aria-hidden="true">
        {Array.from({ length: h.total }, (_, i) => (
          <i key={i} className={i < h.covered ? 'caida' : i === h.covered ? 'siguiente' : ''} />
        ))}
      </div>
      {!breve && (
        <p className="texto-tenue">
          {h.rowsToExit > 0 ? `Faltan ${h.rowsToExit} avances para que tape la salida` : 'La salida está a punto de caer'}
        </p>
      )}
    </div>
  );
}
