import React, { useState } from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import Medalla from '@/components/ui/Medalla';
import { formatNumber } from '@/game/format';
import { chestSlots, monedasPremio, pickRelic } from '@/game/chests';
import { FAMILIAS_HITO, HITOS, familiaVisible, hitoCobrado, hitoListo, progresoHito } from '@/game/hitos';
import { premioHito } from '@/game/metas';
import { TRAMOS } from '@/game/tramos';
import VistaTramo from '@/components/ui/VistaTramo';

const estadoHito = (save, h) => (hitoCobrado(save, h) ? 'lograda' : hitoListo(save, h) ? 'lista' : 'pendiente');

// El descenso: los cinco lugares y sus diez niveles, con cada cofre en su sitio.
// Lo que aún no se ha visto se queda a oscuras.
function Descenso({ save, onClaim }) {
  const cofres = chestSlots(save).map((c, i) => ({ ...c, i })).sort((a, b) => a.level - b.level);
  const reliquia = pickRelic(save);
  const abiertos = save.chestsClaimed || [];
  const listo = cofres.find((c) => !abiertos.includes(c.i) && save.maxLevel >= c.level);
  const siguiente = listo || cofres.find((c) => !abiertos.includes(c.i));
  return (
    <section className="descenso">
      <div className="descenso-vistas">
        {TRAMOS.map((t) => (
          <span key={t.id} style={{ gridColumn: `span ${t.hasta - t.desde + 1}` }} title={save.maxLevel >= t.desde ? t.nombre : 'Sin descubrir'}>
            <VistaTramo id={t.id} apagada={save.maxLevel < t.desde} />
          </span>
        ))}
      </div>
      <div className="descenso-linea">
        {Array.from({ length: 10 }, (_, k) => {
          const cofre = cofres.find((c) => c.level === k + 1);
          const abierto = cofre && abiertos.includes(cofre.i);
          return (
            <span key={k} className={`descenso-nivel ${save.maxLevel > k ? 'descenso-nivel--hecho' : ''}`}>
              {cofre && <IconoPixel nombre={`cofre-${abierto ? 'abierto' : save.maxLevel >= cofre.level ? 'listo' : 'cerrado'}`} px={2} />}
              <span className="num">{k + 1}</span>
            </span>
          );
        })}
      </div>
      {siguiente ? (
        <div className="descenso-pie">
          <p>
            Cofre del nivel {siguiente.level}: <span className="num">{formatNumber(monedasPremio(save, siguiente.coins))}</span> monedas
            {reliquia && ` y ${reliquia.name}`}
          </p>
          {listo && <button type="button" className="btn-buy" onClick={() => onClaim(listo.i)}>Abrir</button>}
        </div>
      ) : <p className="texto-tenue">Has abierto todos los cofres.</p>}
    </section>
  );
}

// Hitos: medallas por familia y, abajo, la nota de la elegida.
export default function PanelHitos({ save, onClaim, onClaimMilestone, onPin, onLog }) {
  const visibles = HITOS.filter((h) => familiaVisible(save, h.familia));
  const [elegido, setElegido] = useState(
    () => (visibles.find((h) => hitoListo(save, h)) || visibles.find((h) => h.id === save.metaFijada) || visibles.find((h) => !hitoCobrado(save, h)) || visibles[0]).id,
  );
  const hito = HITOS.find((h) => h.id === elegido);
  const estado = estadoHito(save, hito);
  const hay = progresoHito(save, hito);
  const fijada = save.metaFijada === hito.id;

  return (
    <div className="hitos">
      <div className="hitos-lista">
        <Descenso save={save} onClaim={onClaim} />
        {Object.entries(FAMILIAS_HITO).map(([familia, nombre]) => {
          const suyos = visibles.filter((h) => h.familia === familia);
          if (!suyos.length) return null;
          return (
            <section key={familia}>
              <h3 className="section-title">
                {nombre} <span className="num">{suyos.filter((h) => hitoCobrado(save, h)).length}/{suyos.length}</span>
              </h3>
              <div className="hitos-medallas">
                {suyos.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className="hito-boton"
                    aria-pressed={h.id === elegido}
                    aria-label={`${h.nombre}, ${{ lograda: 'conseguido', lista: 'listo para cobrar', pendiente: `${progresoHito(save, h)} de ${h.meta}` }[estadoHito(save, h)]}`}
                    onClick={() => setElegido(h.id)}
                  >
                    <Medalla familia={familia} estado={estadoHito(save, h)} icono={h.icono} />
                    <span className="hito-barra"><i style={{ width: `${(100 * progresoHito(save, h)) / h.meta}%` }} /></span>
                    {save.metaFijada === h.id && <span className="hito-fijado"><IconoPixel nombre="fijar" px={1} /></span>}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
        <button type="button" className="btn-ghost btn-sm" onClick={onLog}>
          <IconoPixel nombre="registro" px={1} /> Diario de partidas
        </button>
      </div>

      <div className="pergamino nota hitos-nota" aria-live="polite">
        <div className="nota-cabecera">
          <div>
            <h3 className="section-title">{hito.nombre}</h3>
            <p>{hito.desc}</p>
          </div>
          <span className="hitos-cuenta num">{formatNumber(hay)}/{formatNumber(hito.meta)}</span>
        </div>
        <p className="hitos-premio">
          <IconoPixel nombre="moneda" px={1} /> {formatNumber(monedasPremio(save, hito.monedas))}
          {premioHito(hito).map((p) => <span key={p}>y {p}</span>)}
        </p>
        {estado === 'lista' && <button type="button" className="btn-primary" onClick={() => onClaimMilestone(hito.id)}>Cobrar</button>}
        {estado === 'lograda' && <p className="nota-rama">Conseguido</p>}
        {estado === 'pendiente' && (
          <button type="button" className="btn-ghost" aria-pressed={fijada} onClick={() => onPin(hito.id)}>
            <IconoPixel nombre="fijar" px={1} /> {fijada ? 'Soltar esta meta' : 'Fijar como meta'}
          </button>
        )}
      </div>
    </div>
  );
}
