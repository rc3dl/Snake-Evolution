// Guardado persistente en localStorage con un único objeto.

import { CONFIG, RELICS, SAVE_KEY } from './config';
import { NODE_BY_ID, TREE, nodeMax, statLevel } from './tree';

const RELIC_IDS = Object.keys(RELICS);

export function numeroRanurasConsumibles(save) {
  return 2 + (statLevel(save, 'consumibleExtra') >= 1 ? 1 : 0);
}

export function numeroRanurasAmuleto(save) {
  return 1 + (statLevel(save, 'amuleto2') >= 1 ? 1 : 0);
}

export function guardadoPorDefecto() {
  return {
    version: 3,
    coins: 0,
    tree: {},
    amuletsUnlocked: ['semilla'],
    amuletSelected: 'semilla',
    consumibles: { manzana: 0, pocima: 0, relanzar: 0 },
    loadout: { consumibles: [null, null], challenge: false, amulet2: null, relics: [] },
    relics: [],
    maxLevel: 0,
    bestScore: 0,
    runs: 0,
    log: [],
    chestsClaimed: [],
  };
}

function sanitize(raw) {
  const base = guardadoPorDefecto();
  if (!raw || typeof raw !== 'object') return base;

  const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback);
  const arr = (v, fallback) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : fallback);

  const tree = {};
  if (raw.tree && typeof raw.tree === 'object') {
    TREE.forEach((node) => {
      const lvl = Math.floor(num(raw.tree[node.id], 0));
      if (lvl > 0) tree[node.id] = Math.min(nodeMax(node), lvl);
    });
  }
  // Compatibilidad: los nodos de carta se derivan del nivel guardado.
  Object.keys(tree).forEach((id) => {
    if (NODE_BY_ID[id] && NODE_BY_ID[id].kind === 'card') tree[id] = 1;
  });

  const partial = { tree };
  const slots = numeroRanurasConsumibles(partial);
  const amuletCount = numeroRanurasAmuleto(partial);

  const consumibles = { ...base.consumibles };
  if (raw.consumibles && typeof raw.consumibles === 'object') {
    Object.keys(consumibles).forEach((k) => {
      consumibles[k] = Math.max(0, Math.floor(num(raw.consumibles[k], 0)));
    });
  }

  const amuletsUnlocked = Array.from(new Set(['semilla', ...arr(raw.amuletsUnlocked, [])]));
  const rawLoadout = raw.loadout && typeof raw.loadout === 'object' ? raw.loadout : {};

  const rawConsum = Array.isArray(rawLoadout.consumibles) ? rawLoadout.consumibles : [];
  const loadoutConsum = Array.from({ length: slots }, (_, i) => {
    const id = rawConsum[i];
    return id && consumibles[id] > 0 ? id : null;
  });

  const amulet2 = amuletCount > 1 && amuletsUnlocked.includes(rawLoadout.amulet2) ? rawLoadout.amulet2 : null;

  const relics = arr(raw.relics, []).filter((id) => RELIC_IDS.includes(id));
  const equippedRelics = arr(rawLoadout.relics, [])
    .filter((id) => relics.includes(id))
    .slice(0, CONFIG.relics.maxEquipped);

  const loadout = {
    challenge: !!rawLoadout.challenge,
    consumibles: loadoutConsum,
    amulet2,
    relics: equippedRelics,
  };

  const log = Array.isArray(raw.log)
    ? raw.log
        .filter((r) => r && typeof r === 'object')
        .slice(0, 8)
        .map((r) => ({
          level: Math.floor(num(r.level, 1)),
          coins: Math.round(num(r.coins, 0)),
          maxLevel: Math.floor(num(r.maxLevel, 1)),
          won: !!r.won,
          date: typeof r.date === 'string' ? r.date : '',
        }))
    : [];

  return {
    version: 3,
    coins: Math.max(0, num(raw.coins, 0)),
    tree,
    amuletsUnlocked,
    // `null` = el jugador se quitó el amuleto; solo un valor desconocido vuelve a «Semilla».
    amuletSelected:
      raw.amuletSelected === null || amuletsUnlocked.includes(raw.amuletSelected) ? raw.amuletSelected : 'semilla',
    consumibles,
    loadout,
    relics,
    maxLevel: Math.floor(num(raw.maxLevel, 0)),
    bestScore: num(raw.bestScore, 0),
    runs: Math.floor(num(raw.runs, 0)),
    log,
    chestsClaimed: Array.isArray(raw.chestsClaimed)
      ? raw.chestsClaimed.filter((i) => Number.isInteger(i) && i >= 0)
      : [],
  };
}

export function cargarGuardado() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return guardadoPorDefecto();
    return sanitize(JSON.parse(raw));
  } catch (error) {
    console.warn('Guardado corrupto, se restablecen los valores por defecto.', error);
    return guardadoPorDefecto();
  }
}

export function guardarProgreso(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (error) {
    console.warn('No se pudo guardar la partida.', error);
  }
}

export function reiniciarGuardado() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
  return guardadoPorDefecto();
}

export const SAVE_VERSION = CONFIG.version;
