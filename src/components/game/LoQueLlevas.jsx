import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import GuiaGestos from '@/components/game/GuiaGestos';
import { LINAJES } from '@/game/linajes';

const ROMANOS = ['I', 'II', 'III'];

function Fila({ icono, nombre, children }) {
  return (
    <li>
      <IconoPixel nombre={icono} px={2} />
      <span>
        <b>{nombre}</b>
        <span className="llevas-efecto">{children}</span>
      </span>
    </li>
  );
}

// El linaje despierto, o el que está más cerca y qué hará.
function Linaje({ snap }) {
  const puntos = snap.puntosLinaje;
  const familia = snap.linaje?.familia || Object.keys(puntos).reduce((a, b) => (puntos[b] / LINAJES[b].rangos[0] > puntos[a] / LINAJES[a].rangos[0] ? b : a));
  if (!puntos[familia]) return null;
  const { id, nombre, desc, rangos } = LINAJES[familia];
  const rango = snap.linaje?.rango || 0;
  const faltan = rangos[rango] - puntos[familia];
  return (
    <Fila icono={`linaje-${id}`} nombre={nombre}>
      {rango > 0 ? `${desc[rango - 1]}.` : `Dormido. Al despertar: ${desc[0].charAt(0).toLowerCase()}${desc[0].slice(1)}.`}
      {rango < rangos.length && ` ${rango ? 'Plenitud' : 'Despierta'} con ${faltan} ${faltan === 1 ? 'punto' : 'puntos'} más de ${familia}.`}
    </Fila>
  );
}

// Pausa: qué hace cada cosa que lleva la serpiente. En un teléfono no hay ratón
// que descubra los textos de la partida, así que este es su sitio.
export default function LoQueLlevas({ snap, gestos }) {
  if (!snap.cards.length) return gestos ? <GuiaGestos compacta /> : null;
  return (
    <div className="llevas" tabIndex={0} role="group" aria-label="Lo que llevas">
      <ul>
        <Linaje snap={snap} />
        {snap.cards.map((c) => (
          <Fila key={c.id} icono={`carta-${c.id}`} nombre={`${c.name} ${ROMANOS[c.level - 1]}`}>{c.desc}</Fila>
        ))}
      </ul>
      {gestos && (
        <details>
          <summary>Ver los gestos</summary>
          <GuiaGestos compacta />
        </details>
      )}
    </div>
  );
}
