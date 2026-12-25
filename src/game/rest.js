// Sala de descanso: objetos del suelo, precios y efectos.
// Se compra al pisar el objeto si hay monedas suficientes.

import { CONFIG } from './config';
import { CARD_DEFS, buildOffer, cardMax } from './cards';

const ROMAN = ['I', 'II', 'III'];

export function buildItems(cols, rows, discount = 0) {
  const defs = CONFIG.rest.items;
  const y = Math.max(2, Math.floor(rows / 2) - 4);
  const first = 3;
  const last = cols - 4;

  return defs.map((def, i) => {
    const t = defs.length > 1 ? i / (defs.length - 1) : 0.5;
    const price = Math.round(
      def.base * (1 + CONFIG.rest.pricePerLevel * (CONFIG.rest.afterLevel - 1)) * (1 - discount),
    );
    return {
      id: def.id,
      name: def.name,
      x: Math.round(first + (last - first) * t),
      y: y + (i % 2 === 0 ? 0 : 3),
      price,
      bought: false,
    };
  });
}

export function applyItem(engine, item) {
  const L = engine.levelState;
  const run = engine.run;

  if (item.id === 'carta') {
    const pool = buildOffer(run.cards, engine.cardsUnlocked, 1, {
      maxActive: CONFIG.cards.maxActive,
      activeOrder: run.activeOrder,
      rng: engine.azar.cartas,
    });
    const id = pool[0];
    if (!id) return false;
    engine.applyCard(id);
    engine.notify(`Carta nueva: ${CARD_DEFS[id].name}`);
    return true;
  }

  if (item.id === 'subir') {
    const owned = Object.keys(run.cards).filter(
      (id) => run.cards[id] > 0 && run.cards[id] < cardMax(id),
    );
    if (!owned.length) return false;
    const id = owned[Math.floor(engine.azar.cartas() * owned.length)];
    engine.applyCard(id);
    engine.notify(`${CARD_DEFS[id].name} sube a ${ROMAN[run.cards[id] - 1]}`);
    return true;
  }

  if (item.id === 'escudo') {
    run.shieldUses += 1;
    return true;
  }

  if (item.id === 'monedas') {
    run.coinBonus = (run.coinBonus || 1) * CONFIG.rest.coinBonus;
    return true;
  }

  if (item.id === 'derrumbe') {
    run.hazardSlow = { until: L.n + CONFIG.rest.slowLevels };
    return true;
  }

  return false;
}
