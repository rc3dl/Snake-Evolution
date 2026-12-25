import React from 'react';
import { AMULETS, CONFIG, CONSUMIBLES } from '@/game/config';
import { ASPECTOS, tieneAspecto } from '@/game/aspectos';
import { formatNumber } from '@/game/format';
import FichaObjeto from './FichaObjeto';
import MuestraSerpiente from './MuestraSerpiente';

function BotonCompra({ precio, monedas, nombre, alComprar }) {
  return (
    <button
      type="button"
      className="btn-buy"
      disabled={monedas < precio}
      onClick={alComprar}
      aria-label={`Comprar ${nombre} por ${precio} monedas`}
    >
      {formatNumber(precio)}
    </button>
  );
}

function AccionAspecto({ save, id, aspecto, alElegir }) {
  if (save.aspectos.puesto === id) return <span className="ficha-estado">Puesto</span>;
  if (tieneAspecto(save, id)) {
    return <button type="button" className="btn-ghost btn-sm" onClick={alElegir}>Poner</button>;
  }
  if (aspecto.precio === null) return <span className="ficha-estado">{aspecto.requisito}</span>;
  return <BotonCompra precio={aspecto.precio} monedas={save.coins} nombre={aspecto.nombre} alComprar={alElegir} />;
}

// Tienda del campamento: amuletos, consumibles y aspectos.
export default function CampShop({ save, onBuyAmulet, onBuyConsumible, onChooseSkin }) {
  return (
    <div className="fichas-columnas">
      <section className="fichas">
        <h3 className="section-title">Amuletos</h3>
        {Object.values(AMULETS).map((a) => (
          <FichaObjeto key={a.id} icono={`amuleto-${a.id}`} nombre={a.name} descripcion={a.desc}>
            {save.amuletsUnlocked.includes(a.id) ? (
              <span className="ficha-estado">Tuyo</span>
            ) : (
              <BotonCompra
                precio={CONFIG.unlocks.amulets[a.id]}
                monedas={save.coins}
                nombre={a.name}
                alComprar={() => onBuyAmulet(a.id)}
              />
            )}
          </FichaObjeto>
        ))}
        <h3 className="section-title mt-3">Consumibles</h3>
        {Object.values(CONSUMIBLES).map((c) => (
          <FichaObjeto
            key={c.id}
            icono={`consumible-${c.id}`}
            nombre={c.name}
            detalle={`×${save.consumibles[c.id] || 0}`}
            descripcion={c.desc}
          >
            <BotonCompra
              precio={CONFIG.unlocks.consumibles[c.id]}
              monedas={save.coins}
              nombre={c.name}
              alComprar={() => onBuyConsumible(c.id)}
            />
          </FichaObjeto>
        ))}
      </section>

      <section className="fichas">
        <h3 className="section-title">Aspectos</h3>
        <p className="ficha-descripcion">Cambian los colores de tu serpiente en la partida. No dan ventaja.</p>
        {Object.entries(ASPECTOS).map(([id, a]) => (
          <FichaObjeto
            key={id}
            nombre={a.nombre}
            descripcion={a.desc}
            muestra={<MuestraSerpiente aspecto={id} />}
          >
            <AccionAspecto save={save} id={id} aspecto={a} alElegir={() => onChooseSkin(id)} />
          </FichaObjeto>
        ))}
      </section>
    </div>
  );
}
