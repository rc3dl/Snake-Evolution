import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { formatNumber, formatDecimal } from '@/game/format';

// Margen izquierdo: una barra por fuente de multiplicador, monedas y el
// combo con su temporizador en anillo.
export default function HudLeft({ snap }) {
  if (!snap) return null;

  const bars = snap.multBars || [];
  const ratio = snap.comboWindow > 0 ? Math.max(0, snap.comboTimer / snap.comboWindow) : 0;
  const R = 26;
  const CIRC = 2 * Math.PI * R;

  return (
    <>
      <div className="panel-flat">
        <div className="mbar-head">
          <span>Monedas</span>
          <IconoPixel nombre="moneda" px={1} />
        </div>
        <div className="num text-[1rem] font-bold text-gold text-shadow-hard">{formatNumber(snap.coins)}</div>
      </div>

      <div className="panel-flat space-y-1.5">
        {bars.map((b) => (
          <div key={b.id} className="mbar">
            <div className="mbar-head">
              <span>{b.label}</span>
              <span className="num text-[0.8rem] text-ink">×{formatDecimal(b.value, 2)}</span>
            </div>
            <div className="mbar-track">
              <div
                className="mbar-fill"
                style={{ width: `${Math.min(100, (b.value / 5) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="panel-flat">
        <div className="mbar-head justify-center">
          <span>Combo</span>
        </div>
        <div className="combo-ring">
          <svg width="76" height="76" viewBox="0 0 76 76">
            <circle cx="38" cy="38" r={R} fill="none" stroke="#241d44" strokeWidth="6" shapeRendering="crispEdges" />
            <circle
              cx="38"
              cy="38"
              r={R}
              fill="none"
              stroke={snap.comboMult > 1 ? '#e4572e' : '#4ad66d'}
              strokeWidth="6"
              strokeLinecap="butt"
              shapeRendering="crispEdges"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - ratio)}
            />
          </svg>
          <div className="combo-ring-label">
            <span className="num text-[1rem] font-bold text-ink">{snap.combo}</span>
            <span className="num text-[0.7rem] text-crimson">×{snap.comboMult}</span>
          </div>
        </div>
      </div>
    </>
  );
}
