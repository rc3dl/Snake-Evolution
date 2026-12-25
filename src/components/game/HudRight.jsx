import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import SkillBar from '@/components/game/SkillBar';

const ROMAN = ['I', 'II', 'III'];

// Margen derecho: iconos de cartas con nivel y color de rareza, y las
// habilidades activas con su tecla y su recarga.
export default function HudRight({ snap, onActivate }) {
  if (!snap) return null;

  return (
    <>
      <div className="panel-flat">
        <div className="mbar-head">
          <span>Cartas</span>
          <span className="num text-[0.8rem] text-ink">{snap.cards.length}</span>
        </div>
        <div className="cards-rail mt-1">
          {snap.cards.length === 0 && (
            <span className="font-body text-[0.72rem] leading-snug text-dim/80">Sin cartas todavía</span>
          )}
          {snap.cards.map((c) => (
            <div key={c.id} className={`card-ico rar-${c.rarity}`} title={`${c.name} · ${c.desc}`}>
              <IconoPixel nombre={`carta-${c.id}`} px={2} />
              <span className="card-ico-level">{ROMAN[c.level - 1]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-flat">
        <div className="mbar-head">
          <span>Habilidades</span>
          <span className="num text-[0.8rem] text-ink">{snap.skills.length}</span>
        </div>
        <div className="mt-1">
          <SkillBar snap={snap} onActivate={onActivate} />
        </div>
      </div>

      <div className="panel-flat label-pixel text-[0.5rem]">
        <div className="flex justify-between">
          <span>próxima carta</span>
          <span className="num text-[0.8rem] text-ink">
            {snap.offerCounter}/{snap.applesForOffer}
          </span>
        </div>
      </div>
    </>
  );
}
