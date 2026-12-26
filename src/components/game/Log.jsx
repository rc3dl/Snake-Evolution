import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { boughtTotal, maxTotal } from '@/game/tree';
import { formatNumber } from '@/game/format';

function detalle(r) {
  return [r.arena && 'arena', r.interrumpida && 'interrumpida'].filter(Boolean).join(', ');
}

export default function Log({ save, onBack }) {
  const entradas = save.log || [];
  const cifras = [
    ['Partidas', save.runs],
    ['Nivel máximo', save.maxLevel],
    ['Mejor botín', formatNumber(save.bestScore)],
    ['Mejoras', `${boughtTotal(save)} de ${maxTotal()}`],
  ];

  return (
    <main className="pagina">
      <button type="button" className="btn-ghost btn-sm" onClick={onBack}>Volver</button>
      <h1 className="titulo">Registro</h1>
      <dl className="cifras">
        {cifras.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd className="num">{valor}</dd>
          </div>
        ))}
      </dl>

      <section className="pergamino diario">
        <h2 className="section-title">Últimas partidas</h2>
        {entradas.length === 0 && <p>Aún no hay ninguna. Juega una y aparecerá aquí.</p>}
        {entradas.map((r, i) => (
          <div key={`${r.date}-${i}`} className="diario-linea">
            {r.won ? <IconoPixel nombre="copa" px={2} /> : <span className="diario-nivel">{r.level}</span>}
            <span className="diario-texto">
              <span>{r.won ? 'Victoria' : `Hasta el nivel ${r.level}`}{detalle(r) && `, ${detalle(r)}`}</span>
              <span className="num diario-fecha">{r.date} {r.semilla && <span className="semilla">{r.semilla}</span>}</span>
            </span>
            <span className="diario-monedas num" title="Monedas"><IconoPixel nombre="moneda" px={1} />{formatNumber(r.coins)}</span>
          </div>
        ))}
      </section>
    </main>
  );
}
