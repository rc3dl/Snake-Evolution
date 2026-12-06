import React, { useEffect, useRef } from 'react';
import { Trophy, Skull, Play, GitBranch } from 'lucide-react';
import { formatNumber } from '@/game/format';
import { CARD_DEFS } from '@/game/cards';
import { canBuy, costOf, recommendNode } from '@/game/tree';

const ROMAN = ['I', 'II', 'III'];

const REASON = {
  quit: 'abandonaste',
  hazard: 'te alcanzó el derrumbe',
  death: 'colisión',
};

export default function Results({ result, save, onBuyNode, onRetry, onMenu, onTree }) {
  const retryRef = useRef(null);

  useEffect(() => {
    retryRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onRetry();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onRetry]);

  if (!result) return null;

  const won = result.won;
  const b = result.breakdown;
  const rec = recommendNode(save);
  const recCost = rec ? costOf(save, rec) : 0;
  const recReady = rec ? canBuy(save, rec) : false;

  const rows = [
    { label: 'Manzanas', value: b.apples },
    { label: 'Bonificación de combos', value: b.combo },
    { label: 'Recompensas de nivel', value: b.levels },
    { label: 'Bonificación por tiempo', value: b.time },
    { label: 'Bonificación de victoria', value: b.victory },
    ...(b.rest ? [{ label: 'Sala de descanso', value: b.rest }] : []),
  ];

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8">
      <div className={`panel studs animate-pop overflow-hidden ${won ? 'panel-gold' : ''}`}>
        <div className={`border-b-2 border-dashed border-[#3d3468] px-6 py-5 ${won ? 'bg-jade/10' : 'bg-crimson/10'}`}>
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center border-[3px] ${
                won ? 'border-[#c8892b] bg-gold/10 text-gold' : 'border-[#a3352a] bg-crimson/10 text-crimson'
              }`}
            >
              {won ? <Trophy className="h-5 w-5" /> : <Skull className="h-5 w-5" />}
            </div>
            <div>
              <h2 className={`title-pixel text-[1rem] ${won ? 'text-gold' : 'text-crimson'}`}>
                {won ? 'Victoria' : 'Fin de la partida'}
              </h2>
              <p className="mt-1 font-body text-[0.85rem] text-dim">
                {won
                  ? 'Has completado los 10 niveles'
                  : `Caíste en el nivel ${result.level} · ${REASON[result.reason] || 'colisión'}`}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 px-6 py-5">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between font-body text-[0.9rem]">
              <span className="text-dim">{r.label}</span>
              <span className="num text-ink">{formatNumber(r.value)}</span>
            </div>
          ))}
          <div className="rule my-3" />
          <div className="flex items-center justify-between">
            <span className="font-body text-[0.9rem] text-ink">Monedas totales</span>
            <span className="text-shadow-hard font-heading text-[0.8rem] text-gold">{formatNumber(result.gain)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="panel-flat px-3 py-2">
              <div className="label-pixel text-[0.4rem]">Nivel máximo</div>
              <div className="num mt-1.5 text-[1.05rem] text-ink">{result.maxLevel}</div>
            </div>
            <div className="panel-flat px-3 py-2">
              <div className="label-pixel text-[0.4rem]">Manzanas</div>
              <div className="num mt-1.5 text-[1.05rem] text-ink">{result.applesEaten}</div>
            </div>
          </div>

          {Object.keys(result.cards || {}).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-3">
              {Object.entries(result.cards).map(([id, lvl]) => (
                <span
                  key={id}
                  className={`owned-card rar-${CARD_DEFS[id]?.rarity || 'comun'}`}
                >
                  {CARD_DEFS[id]?.name || id}{' '}
                  <span className="num text-gold">{ROMAN[lvl - 1]}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {rec && (
          <div className="border-t-2 border-dashed border-[#3d3468] bg-[#0b0819]/60 px-6 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="label-pixel text-[0.42rem] text-jade">
                  Mejora recomendada
                </div>
                <div className="mt-1.5 font-heading text-[0.55rem] leading-relaxed text-ink">{rec.name}</div>
                <div className="mt-1 font-body text-[0.78rem] leading-snug text-dim">{rec.desc}</div>
              </div>
              <button
                type="button"
                disabled={!recReady}
                onClick={() => onBuyNode(rec.id)}
                className="btn-buy shrink-0"
              >
                {recReady ? formatNumber(recCost) : `faltan ${formatNumber(recCost - save.coins)}`}
              </button>
            </div>
            <button
              type="button"
              className="mt-3 flex items-center gap-1 font-heading text-[0.42rem] uppercase tracking-[0.1em] text-dim/70 transition hover:text-gold"
              onClick={onTree}
            >
              <GitBranch className="h-3 w-3" /> ver árbol completo
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t-2 border-dashed border-[#3d3468] px-6 py-5 sm:flex-row">
          <button
            ref={retryRef}
            type="button"
            className="btn-primary flex-1"
            onClick={onRetry}
            autoFocus
          >
            <Play className="h-4 w-4" />
            Jugar de nuevo
            <span className="key ml-1">Enter</span>
          </button>
          <button type="button" className="btn-ghost flex-1" onClick={onMenu}>
            Menú principal
          </button>
        </div>
      </div>
    </div>
  );
}