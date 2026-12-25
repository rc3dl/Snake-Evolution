import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';

import { CONFIG } from '@/game/config';

const ROMAN = ['I', 'II', 'III'];

const TYPE_STYLE = {
  Valor: 'type-valor',
  Movilidad: 'type-movilidad',
  Defensa: 'type-defensa',
  Economía: 'type-economia',
  Maldita: 'type-maldita',
};

export default function CardChoice({ offer, hazard, onChoose, onReroll }) {
  if (!offer) return null;
  const { cards, meta } = offer;
  const rerolls = meta?.rerolls || 0;

  return (
    <div className="overlay">
      <div className="panel panel-gold animate-pop w-full max-w-4xl p-4 sm:p-6">
        <div className="mb-5 text-center">
          <span className="chip chip-gold">Elección de carta</span>
          <h2 className="title-pixel mt-3 text-[0.9rem] text-gold sm:text-[1.05rem]">
            Elige una mejora para esta partida
          </h2>
          {hazard && (
            <p className="mt-2 font-body text-[0.8rem] text-crimson">
              El peligro no se detiene · próximo avance en{' '}
              <span className="num">{Math.ceil(hazard.remaining / CONFIG.hazard.refTps)} s</span>
            </p>
          )}
        </div>

        <div className={`grid gap-3 ${cards.length >= 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onChoose(card.id)}
              className={`card-choice ${
                card.kind === 'curse'
                  ? 'card-curse'
                  : card.rarity === 'epica' || card.rarity === 'legendaria'
                    ? 'card-epic'
                    : card.rarity === 'rara'
                      ? 'card-rare'
                      : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`type-badge ${TYPE_STYLE[card.type] || ''}`}>{card.type}</span>
                <span className="num text-[0.8rem] text-dim">
                  {card.kind === 'curse'
                    ? 'maldita'
                    : `${card.level > 1 ? `${ROMAN[card.level - 2]} > ` : ''}${ROMAN[card.level - 1]}`}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <IconoPixel nombre={`carta-${card.id}`} px={3} />
                <span className="text-left font-heading text-[0.55rem] leading-relaxed text-ink">
                  {card.name}
                </span>
              </div>
              <div className="mt-2 text-left font-body text-[0.85rem] leading-snug text-ink/80">
                {card.levels[card.level - 1].desc}
              </div>
              <div className="mt-3 flex items-center gap-1 font-heading text-[0.5rem] uppercase text-dim">
                elegir
              </div>
            </button>
          ))}
        </div>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onReroll}
            disabled={rerolls <= 0}
            className="btn-ghost"
          >
            <IconoPixel nombre="consumible-relanzar" px={1} />
            Relanzar ({rerolls})
          </button>
        </div>
      </div>
    </div>
  );
}
