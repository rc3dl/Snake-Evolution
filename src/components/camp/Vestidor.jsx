import React, { useState } from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { ASPECTOS, tieneAspecto } from '@/game/aspectos';
import { HITOS, progresoHito } from '@/game/hitos';
import { formatNumber } from '@/game/format';
import MuestraSerpiente from './MuestraSerpiente';
import pedestal from '@/assets/interfaz/pedestal.png';

// Cómo se consigue un aspecto, con el avance real si depende de un hito.
function comoSeConsigue(save, aspecto) {
  if (aspecto.hito) {
    const hito = HITOS.find((h) => h.id === aspecto.hito);
    const hay = progresoHito(save, hito);
    return { texto: hito.desc, hay, meta: hito.meta, listo: hay >= hito.meta };
  }
  if (aspecto.precio === null) return { texto: aspecto.requisito };
  return { texto: 'Se compra con monedas del juego', hay: Math.min(aspecto.precio, Math.floor(save.coins)), meta: aspecto.precio };
}

// Vestidor: arriba, la serpiente elegida sobre su pedestal; abajo, un nicho por
// aspecto. Tocar un nicho solo lo enseña: ponérselo o comprarlo es otro paso.
export default function Vestidor({ save, onChooseSkin, onGoals }) {
  const [visto, setVisto] = useState(save.aspectos.puesto);
  const aspecto = ASPECTOS[visto];
  const tiene = tieneAspecto(save, visto);
  const puesto = save.aspectos.puesto === visto;
  const como = tiene ? null : comoSeConsigue(save, aspecto);
  const ids = Object.keys(ASPECTOS);
  const falta = tiene || !aspecto.precio ? 0 : aspecto.precio - save.coins;

  return (
    <div className="vestidor">
      <section className="vestidor-escena" aria-live="polite">
        <div className="vestidor-pose">
          <MuestraSerpiente aspecto={visto} escala={3} />
          <img src={pedestal} width="96" height="34" alt="" />
        </div>
        <div className="vestidor-ficha">
          <h3 className="section-title">{aspecto.nombre}</h3>
          {!como && <p>{aspecto.desc.split('. ')[0]}</p>}
          {como && (
            <div className="vestidor-como">
              <p><IconoPixel nombre="candado" px={1} /> {como.texto}</p>
              {como.meta > 1 && (
                <>
                  <span className="meta-barra" aria-hidden="true"><i style={{ width: `${(100 * como.hay) / como.meta}%` }} /></span>
                  <span className="num">{formatNumber(como.hay)} de {formatNumber(como.meta)}</span>
                </>
              )}
            </div>
          )}
        </div>
        {puesto && <p className="vestidor-puesto">La llevas puesta</p>}
        {!puesto && tiene && <button type="button" className="btn-primary" onClick={() => onChooseSkin(visto)}>Ponérmela</button>}
        {!tiene && aspecto.precio > 0 && (
          <button type="button" className="btn-primary" disabled={falta > 0} onClick={() => onChooseSkin(visto)}>
            {falta > 0 ? `Te faltan ${formatNumber(falta)} monedas` : `Comprar por ${formatNumber(aspecto.precio)}`}
          </button>
        )}
        {!tiene && !aspecto.precio && (
          <button type="button" className="btn-ghost" onClick={onGoals}>{como.listo ? 'Cobrar en Hitos' : 'Ver los hitos'}</button>
        )}
      </section>

      <section>
        <h3 className="section-title">
          Aspectos <span className="num">{ids.filter((id) => tieneAspecto(save, id)).length}/{ids.length}</span>
        </h3>
        <div className="vestidor-nichos">
          {ids.map((id) => {
            const suyo = tieneAspecto(save, id);
            return (
              <button
                key={id}
                type="button"
                className={`nicho ${save.aspectos.puesto === id ? 'nicho--puesto' : ''} ${suyo ? '' : 'nicho--cerrado'}`}
                aria-pressed={visto === id}
                onClick={() => setVisto(id)}
              >
                <MuestraSerpiente aspecto={id} escala={1} />
                {!suyo && <span className="nicho-candado"><IconoPixel nombre="candado" px={1} /></span>}
                <span className="nicho-nombre">{ASPECTOS[id].nombre}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
