import React, { useState } from 'react';
import { RETOS } from '@/game/retos';
import { LARGO_SEMILLA, leerSemilla } from '@/game/azar';
import { formatNumber } from '@/game/format';
import FichaObjeto from './FichaObjeto';
import Brasas from './Brasas';

// Retos permanentes (mapas fijos, sin mejoras) y partida con semilla propia.
export default function PanelRetos({ save, onBrasa, onChallenge, onSeed }) {
  const [texto, setTexto] = useState('');
  const semilla = leerSemilla(texto);
  const largo = texto.replace(/[\s-]/g, '').length;

  return (
    <div className="fichas-columnas">
      <Brasas save={save} onSet={onBrasa} />
      <section className="fichas">
        <h3 className="section-title">Retos</h3>
        <p className="ficha-descripcion">
          Siempre los mismos caminos y las mismas cartas, sin árbol ni equipo. No caducan y el premio se cobra una vez.
        </p>
        {RETOS.map((reto) => {
          const r = save.retos[reto.id];
          return (
            <FichaObjeto
              key={reto.id}
              icono={r?.hecho ? 'hito-logrado' : reto.reglas.arena ? 'arena' : 'retos'}
              nombre={reto.nombre}
              detalle={r?.hecho ? 'superado' : r?.nivel ? `${r.nivel}/${reto.meta}` : null}
              descripcion={`${reto.desc}. Supera el nivel ${reto.meta}${
                r?.hecho ? '.' : ` y gana ${formatNumber(reto.premio)} monedas.`
              }`}
            >
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => onChallenge(reto.id)}
                aria-label={`Jugar el reto ${reto.nombre}`}
              >
                Jugar
              </button>
            </FichaObjeto>
          );
        })}
      </section>

      <section className="fichas">
        <h3 className="section-title">Semilla</h3>
        <p className="ficha-descripcion">
          Cada partida tiene una semilla de {LARGO_SEMILLA} caracteres. Con la misma salen los mismos caminos: compártela o
          repite uno que te gustó. Aquí juegas con tu árbol y tu equipo.
        </p>
        <form
          className="semilla-formulario"
          onSubmit={(e) => {
            e.preventDefault();
            if (semilla) onSeed(semilla);
          }}
        >
          <input
            className="campo-texto semilla"
            value={texto}
            onChange={(e) => setTexto(e.target.value.toUpperCase())}
            maxLength={12}
            placeholder="ABC234"
            aria-label="Semilla"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <button type="submit" className="btn-primary btn-sm" disabled={!semilla}>Jugar</button>
        </form>
        {largo >= LARGO_SEMILLA && !semilla && (
          <p className="ficha-descripcion texto-aviso" role="status">
            No es una semilla válida. Son {LARGO_SEMILLA} letras o números, sin 0, 1, I, L ni O.
          </p>
        )}
      </section>
    </div>
  );
}
