import React from 'react';
import { ArrowLeft, Skull, Trophy } from 'lucide-react';
import { boughtTotal, maxTotal } from '@/game/tree';
import { formatNumber } from '@/game/format';

function Stat({ label, value }) {
  return (
    <div className="panel-flat">
      <div className="label-pixel text-[0.4rem]">{label}</div>
      <div className="num mt-2 text-[1.1rem] text-ink">{value}</div>
    </div>
  );
}

export default function Log({ save, onBack }) {
  const entries = save.log || [];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <button type="button" className="btn-ghost btn-sm" onClick={onBack}>
        <ArrowLeft className="h-3.5 w-3.5" /> Volver
      </button>

      <h1 className="title-pixel mt-5 text-[1rem] text-gold">Registro</h1>
      <p className="mt-2 font-body text-[0.85rem] text-dim">Tus partidas y el progreso de la serpiente.</p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Partidas" value={save.runs} />
        <Stat label="Nivel máx." value={save.maxLevel} />
        <Stat label="Mejor botín" value={formatNumber(save.bestScore)} />
        <Stat label="Mejoras" value={`${boughtTotal(save)}/${maxTotal()}`} />
      </div>

      <h2 className="section-title mt-6">Últimas partidas</h2>
      <div className="mt-3 space-y-2.5 pb-10">
        {entries.length === 0 && (
          <div className="panel-flat font-body text-[0.85rem] text-dim">
            Aún no hay partidas registradas. Juega una y aparecerá aquí.
          </div>
        )}
        {entries.map((r, i) => (
          <div key={`${r.date}-${i}`} className="row">
            <div className="flex items-center gap-2">
              {r.won ? (
                <Trophy className="h-3.5 w-3.5 text-jade" />
              ) : (
                <Skull className="h-3.5 w-3.5 text-crimson" />
              )}
              <div>
                <div className="font-body text-[0.9rem] text-ink">
                  {r.won ? 'Victoria' : `Nivel ${r.level}`}
                </div>
                <div className="num text-[0.75rem] text-dim/70">{r.date}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="num text-[0.95rem] text-gold">{formatNumber(r.coins)}</div>
              <div className="label-pixel text-[0.38rem]">monedas</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
