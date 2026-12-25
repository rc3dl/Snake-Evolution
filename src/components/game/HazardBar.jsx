import React from 'react';
import { Flame, Mountain, Snowflake } from 'lucide-react';
import { CONFIG } from '@/game/config';

export default function HazardBar({ snap, compacto = false }) {
  const h = snap?.hazard;
  if (!h) return null;

  const cave = snap.zone === 'cave';
  const Icon = cave ? Flame : Mountain;
  const ratio = h.total ? h.covered / h.total : 0;
  const seconds = Math.max(0, Math.ceil(h.remaining / CONFIG.hazard.refTps));
  const urgent = h.warning && !h.frozen;

  return (
    <div
      className={`border-2 px-2.5 py-1.5 transition-colors ${
        urgent ? 'border-crimson/70 bg-[#2a110b]' : 'border-[#2b2350] bg-[#0b0819]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${cave ? 'text-crimson' : 'text-gold'}`} />
          <span className="label-pixel">{h.label}</span>
          {h.frozen && (
            <span className="chip border-ice/60 text-ice">
              <Snowflake className="h-2.5 w-2.5" />
              <span className="num">{h.freezeLeft}</span>
            </span>
          )}
          {h.reduction > 0 && (
            <span className="chip text-dim">
              −{Math.round(h.reduction * 100)} %
            </span>
          )}
        </div>

        <span
          className={`font-heading text-[0.5rem] ${urgent ? 'text-crimson' : 'text-ink'}`}
        >
          {h.frozen ? 'detenido' : h.warning ? '¡aviso!' : `${h.remaining} t`}
          {!h.frozen && <span className="text-dim/70"> · {seconds}s</span>}
        </span>
      </div>

      <div className={`meter danger mt-1.5 h-[10px] ${urgent ? 'animate-glow' : ''}`}>
        <i style={{ width: `${ratio * 100}%` }} />
      </div>

      <div className={`label-pixel mt-1.5 flex items-center justify-between text-[0.4rem] text-dim/70 ${compacto ? 'hidden' : ''}`}>
        <span>
          frente <span className="num text-[0.75rem] tracking-normal">{h.covered}</span>/{h.total}
        </span>
        <span>
          salida en <span className="num text-[0.75rem] tracking-normal">{h.rowsToExit}</span> avances
        </span>
      </div>
    </div>
  );
}
