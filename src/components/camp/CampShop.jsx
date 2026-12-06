import React from 'react';
import { AMULETS, CONFIG, CONSUMIBLES } from '@/game/config';
import { formatNumber } from '@/game/format';

// Tienda del campamento: amuletos y consumibles.
export default function CampShop({ save, onBuyAmulet, onBuyConsumible }) {
  return (
    <div className="shop-grid">
      <div className="shop-col">
        <div className="section-title">Amuletos</div>
        {Object.values(AMULETS).map((a) => {
          const unlocked = save.amuletsUnlocked.includes(a.id);
          const price = CONFIG.unlocks.amulets[a.id];
          return (
            <div key={a.id} className="shop-item" title={a.desc}>
              <span className="shop-item-name">{a.name}</span>
              {unlocked ? (
                <span className="shop-owned">propio</span>
              ) : (
                <button
                  type="button"
                  className="btn-buy"
                  disabled={save.coins < price}
                  onClick={() => onBuyAmulet(a.id)}
                >
                  {formatNumber(price)}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="shop-col">
        <div className="section-title">Consumibles</div>
        {Object.values(CONSUMIBLES).map((c) => {
          const owned = save.consumibles[c.id] || 0;
          const price = CONFIG.unlocks.consumibles[c.id];
          return (
            <div key={c.id} className="shop-item" title={c.desc}>
              <span className="shop-item-name">{c.name}</span>
              <span className="num text-[0.75rem] text-dim">×{owned}</span>
              <button
                type="button"
                className="btn-buy"
                disabled={save.coins < price}
                onClick={() => onBuyConsumible(c.id)}
              >
                {formatNumber(price)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}