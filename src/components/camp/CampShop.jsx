import React from 'react';
import { AMULETS, CONFIG, CONSUMIBLES } from '@/game/config';
import { formatNumber } from '@/game/format';
import { OBRAS } from '@/game/obras';
import FichaObjeto from './FichaObjeto';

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

// Tienda del campamento: amuletos y consumibles (los aspectos están en el Vestidor).
export default function CampShop({ save, onBuyAmulet, onBuyConsumible, onWorks }) {
  return (
    <div className="fichas-columnas">
      <button type="button" className="btn-primary tienda-obras" onClick={onWorks}>
        Obras del campamento <span className="num">{save.obras.hechas.length}/{OBRAS.length}</span>
      </button>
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
      </section>

      <section className="fichas">
        <h3 className="section-title">Consumibles</h3>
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
    </div>
  );
}
