import React from 'react';
import { AMULETS, CONSUMIBLES, RELICS } from '@/game/config';
import { numeroRanurasAmuleto, numeroRanurasConsumibles } from '@/game/save';

// Equipo: amuletos equipados, consumibles, reliquias y el desafío (hoja «Equipo»).
export default function EquipmentPanel({
  save,
  onSelectAmulet,
  onToggleConsumible,
  onToggleRelic,
  onToggleChallenge,
}) {
  const count = numeroRanurasConsumibles(save);
  const slots = Array.from({ length: count }, (_, i) => (save.loadout.consumibles || [])[i] || null);
  const amuletCount = numeroRanurasAmuleto(save);
  const amuletSlotsList = [save.amuletSelected, save.loadout.amulet2 || null].slice(0, amuletCount);
  const unlockedAmulets = Object.values(AMULETS).filter((a) => save.amuletsUnlocked.includes(a.id));
  const ownedConsumibles = Object.values(CONSUMIBLES).filter((c) => (save.consumibles[c.id] || 0) > 0);
  const ownedRelics = Object.values(RELICS).filter((r) => (save.relics || []).includes(r.id));
  const equippedRelics = save.loadout.relics || [];

  return (
    <div className="flex flex-col gap-2">
      <div>
        <div className="label-pixel mb-1.5 text-[0.42rem]">
          Amuleto{amuletCount > 1 ? 's' : ''}
        </div>
        <div className="equip-chips">
          {unlockedAmulets.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`equip-chip ${amuletSlotsList.includes(a.id) ? 'equip-chip-on' : ''}`}
              onClick={() => onSelectAmulet(a.id)}
              title={a.desc}
            >
              {a.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="label-pixel mb-1.5 text-[0.42rem]">
          Consumibles
        </div>
        <div className="flex gap-1">
          {slots.map((id, i) => {
            const item = CONSUMIBLES[id];
            return (
              <button
                key={i}
                type="button"
                className={`equip-slot ${item ? 'equip-slot-on' : ''}`}
                disabled={!item}
                onClick={() => item && onToggleConsumible(item.id)}
                title={item ? 'Pulsa para quitar' : 'Ranura libre'}
              >
                {item ? item.name : 'vacío'}
              </button>
            );
          })}
        </div>
        {ownedConsumibles.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {ownedConsumibles.map((c) => {
              const equipped = slots.includes(c.id);
              const full = !equipped && slots.every(Boolean);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`equip-chip ${equipped ? 'equip-chip-on' : ''}`}
                  disabled={full}
                  onClick={() => onToggleConsumible(c.id)}
                  title={c.desc}
                >
                  {c.name} ×{save.consumibles[c.id]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="label-pixel mb-1.5 text-[0.42rem]">
          Reliquias {equippedRelics.length}/3
        </div>
        {ownedRelics.length === 0 ? (
          <div className="font-body text-[0.72rem] text-dim/70">Abre cofres para conseguirlas</div>
        ) : (
          <div className="flex flex-wrap gap-1">
            {ownedRelics.map((r) => {
              const on = equippedRelics.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  className={`equip-chip ${on ? 'equip-chip-on' : ''}`}
                  onClick={() => onToggleRelic(r.id)}
                  title={r.name}
                >
                  {r.icon} {r.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleChallenge}
        className={`flex items-center justify-between border-2 px-2 py-1.5 text-left font-body text-[0.78rem] transition-colors ${
          save.loadout.challenge
            ? 'border-gold bg-gold/15 text-gold'
            : 'border-[#3d3468] bg-[#0d0a1c] text-dim hover:border-[#c8892b]'
        }`}
      >
        <span>Arena 16 × 16 · monedas ×1,5</span>
        <span className="font-heading text-[0.45rem]">{save.loadout.challenge ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  );
}