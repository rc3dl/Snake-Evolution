import React from 'react';
import { formatNumber } from '@/game/format';
import { chestSlots } from '@/game/chests';
import { RELIC_LIST } from '@/game/config';

// Ranuras de cofres: se abren al alcanzar el nivel indicado y entregan
// monedas y una reliquia que aún no tengas.
export default function ChestSlots({ save, onClaim }) {
  const claimed = save.chestsClaimed || [];
  const slots = chestSlots(save);
  const pendingRelic = RELIC_LIST.some((r) => !(save.relics || []).includes(r.id));

  return (
    <div className="flex flex-col gap-1">
      <div className="chest-slots">
        {slots.map((slot, i) => {
          const open = claimed.includes(i);
          const ready = !open && save.maxLevel >= slot.level;
          const cls = open ? 'chest-slot chest-slot-done' : ready ? 'chest-slot chest-slot-ready' : 'chest-slot';
          return (
            <button
              key={i}
              type="button"
              className={cls}
              disabled={!ready}
              onClick={() => onClaim(i)}
            >
              <div className="text-[13px] leading-none">{open ? '📦' : ready ? '🎁' : '🔒'}</div>
              <div className="mt-1">
                {open
                  ? 'abierto'
                  : ready
                    ? `+${formatNumber(slot.coins)}${pendingRelic ? ' 🧿' : ''}`
                    : `niv. ${slot.level}`}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}