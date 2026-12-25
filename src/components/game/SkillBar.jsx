import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';

const ROMAN = ['I', 'II', 'III'];

// Habilidades activas: icono, tecla y recarga. Una por línea (margen derecho).
export default function SkillBar({ snap, onActivate }) {
  if (!snap) return null;
  const skills = snap.skills || [];

  if (skills.length === 0) {
    return (
      <span className="font-body text-[0.72rem] leading-snug text-dim/80">
        Sin habilidades activas · consigue cartas de Movilidad
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {skills.map((s, i) => {
        const cd = s.cooldown;
        const ready = cd <= 0 && (s.uses === null || s.uses > 0);
        const ratio = s.cooldownMax ? Math.min(1, cd / s.cooldownMax) : 0;
        return (
          <button
            key={s.id}
            type="button"
            disabled={!ready}
            onClick={() => onActivate(i)}
            className={`skill ${ready ? 'skill-ready' : ''} ${s.active ? 'skill-active' : ''}`}
            title={s.name}
          >
            <div className="flex items-center gap-1">
              <IconoPixel nombre={`carta-${s.id}`} px={1} />
              <span className="flex-1 truncate font-body text-[0.78rem] font-bold text-ink">{s.name}</span>
              <span className="num text-[0.7rem] text-dim">{ROMAN[s.level - 1]}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[0.72rem] text-dim">
              <span className="key">{s.key === 'Espacio' ? 'esp' : s.key}</span>
              <span className="num">
                {s.uses !== null
                  ? `${s.uses} usos`
                  : cd > 0
                    ? `${cd} t`
                    : s.active
                      ? 'activa'
                      : 'lista'}
              </span>
            </div>
            {s.cooldownMax > 0 && (
              <div className="mt-1 h-[4px] overflow-hidden bg-[#08060f]">
                <div
                  className="h-full bg-jade"
                  style={{ width: `${(1 - ratio) * 100}%` }}
                />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
