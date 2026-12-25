import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { formatNumber, formatDecimal } from '@/game/format';

const ROMAN = ['I', 'II', 'III'];
// Gesto con el que se activa cada ranura de habilidad (ver lib/gestos.js).
const GESTO_RANURA = ['toca', '2 dedos'];

// Franja inferior del teléfono: monedas, combo, multiplicadores, cartas y
// habilidades. Es SOLO informativa: en el teléfono no hay botones, todo se
// controla con gestos (deslizar, tocar, tocar con dos dedos, mantener).
export default function HudMovil({ snap }) {
  if (!snap) return null;
  // El combo ya tiene su casilla, y la zona solo interesa si multiplica.
  const barras = (snap.multBars || []).filter((b) => b.id === 'valor' || (b.id === 'zona' && b.value !== 1));
  const habilidades = snap.skills || [];

  return (
    <div className="hud-movil" aria-live="off">
      <div className="hm-fila">
        <span className="hm-chip hm-monedas">
          <IconoPixel nombre="moneda" px={1} />
          <span className="num">{formatNumber(snap.coins)}</span>
        </span>
        <span className={`hm-chip ${snap.comboMult > 1 ? 'hm-chip-caliente' : ''}`}>
          <span className="hm-etiqueta">combo</span>
          <span className="num">{snap.combo}</span>
          <span className="num hm-mult">×{snap.comboMult}</span>
        </span>
        {barras.map((b) => (
          <span key={b.id} className="hm-chip hm-chip-tenue">
            <span className="hm-etiqueta">{b.label}</span>
            <span className="num">×{formatDecimal(b.value, 2)}</span>
          </span>
        ))}
      </div>

      <div className="hm-fila">
        {habilidades.length === 0 && (
          <span className="hm-vacio">Sin habilidades · las cartas de Movilidad las dan</span>
        )}
        {habilidades.map((s, i) => {
          const lista = s.cooldown <= 0 && (s.uses === null || s.uses > 0);
          const ratio = s.cooldownMax ? Math.min(1, s.cooldown / s.cooldownMax) : 0;
          return (
            <div key={s.id} className={`hm-habilidad ${lista ? 'hm-habilidad-lista' : ''} ${s.active ? 'hm-habilidad-activa' : ''}`}>
              <IconoPixel nombre={`carta-${s.id}`} px={2} />
              <span className="hm-habilidad-datos">
                <span className="hm-habilidad-nombre">
                  {s.name} <span className="num">{ROMAN[s.level - 1]}</span>
                </span>
                <span className="hm-habilidad-estado">
                  <span className="hm-gesto">{GESTO_RANURA[i] || ''}</span>
                  <span className="num">
                    {s.uses !== null ? `${s.uses} usos` : s.cooldown > 0 ? `${s.cooldown} t` : s.active ? 'activa' : 'lista'}
                  </span>
                </span>
                {s.cooldownMax > 0 && (
                  <span className="hm-barra">
                    <i style={{ width: `${(1 - ratio) * 100}%` }} />
                  </span>
                )}
              </span>
            </div>
          );
        })}
        <span className="hm-chip hm-chip-tenue hm-cartas" title="Cartas de esta partida">
          <span className="hm-etiqueta">cartas</span>
          <span className="num">{snap.cards.length}</span>
          <span className="num hm-sub">{snap.offerCounter}/{snap.applesForOffer}</span>
        </span>
      </div>
    </div>
  );
}
