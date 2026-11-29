// Cofres: ranuras del campamento y entrega de reliquias.

import { CONFIG, RELIC_LIST } from './config';
import { statLevel } from './tree';

export function chestSlots(save) {
  const slots = [...CONFIG.chests.slots];
  if (statLevel(save, 'cofreExtra') >= 1) slots.push({ level: 12, coins: 900 });
  return slots;
}

// Reliquia al azar entre las que aún no tienes. `luck` sube la probabilidad
// de que salga de la mitad más rara de la lista.
export function pickRelic(save, luck = 0) {
  const owned = save.relics || [];
  const pool = RELIC_LIST.filter((r) => !owned.includes(r.id));
  if (!pool.length) return null;
  const rare = pool.slice(Math.ceil(pool.length / 2));
  const useRare = rare.length > 0 && Math.random() < 0.5 + luck;
  const list = useRare ? rare : pool;
  return list[Math.floor(Math.random() * list.length)];
}