// Cofres del campamento: se abren al alcanzar un nivel. Las reliquias que dan
// son las de CONFIG.chests.relics; el resto se consigue con hitos (hitos.js).

import { CONFIG, RELICS } from './config';
import { statLevel } from './tree';

export function chestSlots(save) {
  const slots = [...CONFIG.chests.slots];
  if (statLevel(save, 'cofreExtra') >= 1) slots.push(CONFIG.chests.extra);
  return slots;
}

/** Monedas de un premio con la mejora «Suerte» del árbol. */
export function monedasPremio(save, monedas) {
  return Math.round(monedas * (1 + CONFIG.chests.luckPerLevel * statLevel(save, 'suerteCofre')));
}

/** Próxima reliquia de cofre que falta, en orden fijo, o null. */
export function pickRelic(save) {
  const id = CONFIG.chests.relics.find((r) => !(save.relics || []).includes(r));
  return id ? RELICS[id] : null;
}
