import React, { useEffect, useRef } from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import PuntosLinaje from '@/components/ui/PuntosLinaje';
import { CONFIG } from '@/game/config';
import { LINAJES, aporteLinaje } from '@/game/linajes';

const ADMITE_MS = 260;
const ROMANOS = ['I', 'II', 'III'];
const RAREZAS = { comun: 'Común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria' };
// Cada familia tiene su propio marco (herramientas/generar_interfaz.py).
const MARCOS = { Valor: 'valor', Movilidad: 'movilidad', Defensa: 'defensa', Economía: 'economia', Maldita: 'maldita' };

// Qué hace esta carta por el linaje. Si lo despierta, lo dice con palabras.
function Aporte({ aporte }) {
  if (!aporte) return null;
  const { nombre, aviso } = LINAJES[aporte.familia];
  return (
    <span className={`carta-linaje ${aporte.despierta ? 'carta-linaje--despierta' : ''}`}>
      {aporte.despierta === 0 && <PuntosLinaje familia={aporte.familia} puntos={aporte.puntos} />}
      {aporte.despierta > 0 && <IconoPixel nombre={`linaje-${aporte.id}`} px={1} />}
      {aporte.despierta > 0 && (aporte.despierta === 1 ? 'Despierta' : 'Culmina')}
      {aporte.despierta > 0 && <span className="carta-linaje-cual">el {nombre.replace('Linaje ', '')}</span>}
      {aporte.despierta > 0 && <span className="carta-linaje-efecto">{aviso[aporte.despierta - 1]}</span>}
    </span>
  );
}

function Carta({ carta, aporte, tecla, orden, alElegir }) {
  const maldita = carta.kind === 'curse';
  const nivel = ROMANOS[carta.level - 1];
  return (
    <button type="button" className={`carta card-choice carta--${maldita ? 'maldita' : MARCOS[carta.type] || 'valor'}`} style={{ '--orden': orden }} onClick={alElegir}>
      <span className="carta-familia">{carta.type}</span>
      <span className="carta-dibujo"><IconoPixel nombre={`carta-${carta.id}`} px={5} /></span>
      <span className="carta-nombre">{carta.name}</span>
      <span className="carta-efecto">{carta.levels[carta.level - 1].desc}</span>
      <Aporte aporte={aporte} />
      <span className={`carta-rareza carta-rareza--${carta.rarity}`}>
        {maldita ? 'Tiene un precio' : `${RAREZAS[carta.rarity] || ''}, ${carta.level > 1 ? `sube a nivel ${nivel}` : `nivel ${nivel}`}`}
      </span>
      <span className="tecla carta-tecla" aria-hidden="true">{tecla}</span>
    </button>
  );
}

// Elección de carta. En el ordenador también con las teclas 1 a 5. No se enfoca
// ninguna carta: quien venía pulsando Espacio la elegiría sin querer.
export default function CardChoice({ offer, snap, hazard, onChoose, onReroll }) {
  const elegirRef = useRef(null);
  // Las cartas aparecen cuando ya se ha visto el mordisco; hasta entonces un giro
  // que llega tarde no debe elegir ninguna.
  const abierta = useRef(performance.now());
  const elegir = (carta) => {
    if (carta && performance.now() - abierta.current >= ADMITE_MS) onChoose(carta.id);
  };
  elegirRef.current = (i) => elegir(offer?.cards[i]);
  useEffect(() => {
    const alTeclear = (e) => {
      if (/^[1-5]$/.test(e.key) && !e.repeat) elegirRef.current(Number(e.key) - 1);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  if (!offer) return null;
  const enMano = Object.fromEntries((snap?.cards || []).map((c) => [c.id, c.level]));
  const relanzar = offer.meta?.rerolls || 0;

  return (
    <div className="overlay overlay--cartas" role="dialog" aria-label="Elige una carta">
      <div className="eleccion" data-cartas={offer.cards.length}>
        <h2 className="titulo">Elige una carta</h2>
        {hazard && (
          <p className="eleccion-peligro">
            {hazard.label === 'Lava' ? 'La lava' : 'El derrumbe'} no espera: avanza en <span className="num">{Math.ceil(hazard.remaining / CONFIG.hazard.refTps)}</span> s
          </p>
        )}
        <div className="eleccion-cartas">
          {offer.cards.map((carta, i) => (
            <Carta key={carta.id} carta={carta} aporte={aporteLinaje(enMano, carta.id, snap?.linaje)} tecla={i + 1} orden={i} alElegir={() => elegir(carta)} />
          ))}
        </div>
        {relanzar > 0 && (
          <button type="button" onClick={onReroll} className="btn-ghost">
            <IconoPixel nombre="consumible-relanzar" px={1} />
            Cambiar las cartas <span className="num">({relanzar})</span>
          </button>
        )}
      </div>
    </div>
  );
}
