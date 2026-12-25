import React, { useEffect, useRef, useState } from 'react';
import { GitBranch, Play, Skull } from 'lucide-react';
import IconoPixel from '@/components/ui/IconoPixel';
import { formatNumber } from '@/game/format';
import { CARD_DEFS } from '@/game/cards';
import { RETO_POR_ID } from '@/game/retos';
import { canBuy, costOf, recommendNode } from '@/game/tree';

const ROMAN = ['I', 'II', 'III'];

// Qué acabó la partida, dicho de forma que se entienda qué cambiar.
const CAUSA = {
  derrumbe: 'el derrumbe alcanzó tu cuerpo',
  cuerpo: 'chocaste con tu propio cuerpo',
  borde: 'chocaste con el borde',
  muro: 'chocaste con un obstáculo',
};

function causa(result) {
  if (result.reason === 'quit') return 'abandonaste';
  if (result.choque === 'derrumbe' && result.level > 5) return 'la lava alcanzó tu cuerpo';
  return CAUSA[result.choque] || 'chocaste';
}

function Semilla({ semilla, alRepetir }) {
  const [copiada, setCopiada] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(semilla);
      setCopiada(true);
    } catch { /* sin portapapeles: la semilla está a la vista */ }
  };
  return (
    <div className="ficha">
      <IconoPixel nombre="semilla-camino" px={2} />
      <span className="ficha-texto">
        <span className="ficha-nombre">Semilla <span className="semilla">{semilla}</span></span>
        <span className="ficha-descripcion">Los mismos caminos, otra vez o para otra persona.</span>
      </span>
      <span className="ficha-accion flex flex-col gap-1.5 sm:flex-row">
        <button type="button" className="btn-ghost btn-sm" onClick={copiar}>{copiada ? 'Copiada' : 'Copiar'}</button>
        {alRepetir && <button type="button" className="btn-ghost btn-sm" onClick={alRepetir}>Repetir</button>}
      </span>
    </div>
  );
}

export default function Results({ result, save, onBuyNode, onRetry, onReplaySeed, onMenu, onTree }) {
  const retryRef = useRef(null);

  // Enter pulsa el botón enfocado: por defecto «Jugar de nuevo», pero si se
  // lleva el foco a «Menú principal», Enter va al menú.
  useEffect(() => {
    retryRef.current?.focus({ preventScroll: true });
  }, []);

  if (!result) return null;

  const reto = result.reto ? RETO_POR_ID[result.reto] : null;
  const won = result.won;
  const b = result.breakdown;
  const rec = reto ? null : recommendNode(save);
  const recCost = rec ? costOf(save, rec) : 0;
  const recReady = rec ? canBuy(save, rec) : false;

  const titulo = won ? (reto ? 'Reto superado' : 'Victoria') : 'Fin de la partida';
  const detalle = won
    ? reto ? reto.nombre : 'Has completado los 10 niveles'
    : `Nivel ${result.level}: ${causa(result)}`;

  // En un reto solo se cobra su premio; en una partida normal, todo esto.
  const rows = reto
    ? []
    : [
        { label: 'Manzanas', value: b.apples },
        { label: 'Bonificación de combos', value: b.combo },
        { label: 'Recompensas de nivel', value: b.levels },
        { label: 'Bonificación por tiempo', value: b.time },
        { label: 'Bonificación de victoria', value: b.victory },
        { label: 'Sala de descanso', value: b.rest },
      ].filter((r) => r.value);

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8">
      <div className={`panel studs animate-pop overflow-hidden ${won ? 'panel-gold' : ''}`}>
        <div className={`border-b-2 border-dashed border-[#3d3468] px-6 py-5 ${won ? 'bg-jade/10' : 'bg-crimson/10'}`}>
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center border-[3px] ${
                won ? 'border-[#c8892b] bg-gold/10' : 'border-[#a3352a] bg-crimson/10 text-crimson'
              }`}
            >
              {won ? <IconoPixel nombre="copa" px={2} /> : <Skull className="h-5 w-5" />}
            </div>
            <div>
              <h2 className={`title-pixel text-[1rem] ${won ? 'text-gold' : 'text-crimson'}`}>{titulo}</h2>
              <p className="mt-1 font-body text-[0.95rem] text-ink">{detalle}</p>
              {result.cambioDificultad < 0 && (
                <p className="mt-0.5 font-body text-[0.85rem] text-dim">El próximo camino será más tranquilo.</p>
              )}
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
          {rows.length > 0 && <div className="rule my-3" />}
          <div className="flex items-center justify-between">
            <span className="font-body text-[0.9rem] text-ink">
              {reto ? (result.gain ? 'Premio del reto' : won ? 'Premio ya cobrado' : `Premio al superar el nivel ${reto.meta}`) : 'Monedas ganadas'}
            </span>
            <span className="text-shadow-hard font-heading text-[0.8rem] text-gold">
              {formatNumber(reto && !won ? reto.premio : result.gain)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="panel-flat px-3 py-2">
              <div className="label-pixel text-[0.5rem]">Niveles superados</div>
              <div className="num mt-1.5 text-[1.05rem] text-ink">{result.superados}</div>
            </div>
            <div className="panel-flat px-3 py-2">
              <div className="label-pixel text-[0.5rem]">Manzanas</div>
              <div className="num mt-1.5 text-[1.05rem] text-ink">{result.applesEaten}</div>
            </div>
          </div>

          {Object.keys(result.cards || {}).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-3">
              {Object.entries(result.cards).map(([id, lvl]) => (
                <span key={id} className={`owned-card inline-flex items-center gap-1.5 rar-${CARD_DEFS[id]?.rarity || 'comun'}`}>
                  <IconoPixel nombre={`carta-${id}`} px={1} />
                  {CARD_DEFS[id]?.name || id} <span className="num text-gold">{ROMAN[lvl - 1]}</span>
                </span>
              ))}
            </div>
          )}

          {!reto && result.versionMapas > 0 && (
            <div className="pt-3">
              <Semilla semilla={result.semilla} alRepetir={result.semillaElegida ? null : onReplaySeed} />
            </div>
          )}
        </div>

        {rec && (
          <div className="border-t-2 border-dashed border-[#3d3468] bg-[#0b0819]/60 px-6 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="label-pixel text-[0.5rem] text-jade">Mejora recomendada</div>
                <div className="mt-1.5 font-heading text-[0.55rem] leading-relaxed text-ink">{rec.name}</div>
                <div className="mt-1 font-body text-[0.85rem] leading-snug text-dim">{rec.desc}</div>
              </div>
              <button type="button" disabled={!recReady} onClick={() => onBuyNode(rec.id)} className="btn-buy shrink-0">
                {recReady ? formatNumber(recCost) : `faltan ${formatNumber(recCost - save.coins)}`}
              </button>
            </div>
            <button
              type="button"
              className="mt-3 flex min-h-[36px] items-center gap-1 font-heading text-[0.5rem] uppercase tracking-[0.1em] text-dim transition hover:text-gold"
              onClick={onTree}
            >
              <GitBranch className="h-3 w-3" /> ver árbol completo
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t-2 border-dashed border-[#3d3468] px-6 py-5 sm:flex-row">
          <button ref={retryRef} type="button" className="btn-primary flex-1" onClick={onRetry}>
            <Play className="h-4 w-4" />
            {reto ? 'Repetir reto' : 'Jugar de nuevo'}
          </button>
          <button type="button" className="btn-ghost flex-1" onClick={onMenu}>
            Menú principal
          </button>
        </div>
      </div>
    </div>
  );
}
