import React from 'react';
import { Shield, Zap } from 'lucide-react';
import { formatNumber, formatDecimal } from '@/game/format';
import { ZONE_LABEL } from '@/game/config';
import HazardBar from '@/components/game/HazardBar';

// Margen superior: barra V / T y peligro del derrumbe.
// `compacto` (teléfono) quita la línea de detalle para dejar sitio al tablero.
export default function Hud({ snap, compacto = false }) {
  if (!snap) return null;
  const pct = Math.min(100, (snap.value / snap.target) * 100);
  const unlocked = snap.exitUnlocked;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="chip chip-accent">NIVEL {snap.level}</span>
          <span className="label-pixel truncate">
            {ZONE_LABEL[snap.zone]}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {compacto && !unlocked && (
            <span className="chip num">faltan {Math.max(0, snap.requiredL - snap.length)} seg</span>
          )}
          {snap.invuln > 0 && (
            <span className="chip chip-hot">
              <Zap className="h-2.5 w-2.5" />
              <span className="num">{snap.invuln}</span>
            </span>
          )}
          {snap.shieldUses > 0 && (
            <span className="chip">
              <Shield className="h-2.5 w-2.5 text-ice" />
              <span className="num">{snap.shieldUses}</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="label-pixel shrink-0">
          Valor
        </span>
        <div className="progress flex-1">
          <div
            className={`progress-fill ${unlocked ? 'progress-fill-done' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className={`shrink-0 font-heading text-[0.55rem] ${unlocked ? 'text-jade' : 'text-ink'}`}>
          {formatNumber(snap.value)} / {formatNumber(snap.target)}
        </span>
      </div>

      <div className={`flex items-center justify-between gap-2 text-[0.78rem] ${compacto ? 'hidden' : ''}`}>
        <span className="truncate font-body text-dim">
          {unlocked
            ? 'Trampilla abierta · cruza la salida'
            : `Faltan ${formatNumber(Math.max(0, snap.target - snap.value))} de valor · ${Math.max(
                0,
                snap.requiredL - snap.length,
              )} segmentos`}
        </span>
        <span className="num shrink-0 text-dim/70">
          Cuerpo {snap.length}/{snap.requiredL} · valor por segmento {formatDecimal(snap.w)}
        </span>
      </div>

      {snap.hazard ? (
        <HazardBar snap={snap} compacto={compacto} />
      ) : (
        <div className="chip chip-gold w-full justify-center py-1.5">
          sala de descanso · sin derrumbe
        </div>
      )}
    </div>
  );
}