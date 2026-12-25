// ============================================================================
// Acciones del campamento
// ----------------------------------------------------------------------------
// Reglas de progresión que antes vivían dentro de Home.jsx: comprar, equipar,
// abrir cofres, preparar una partida y registrar su resultado.
//
// Todas son FUNCIONES PURAS: reciben el guardado y devuelven un guardado
// nuevo, sin tocar React ni localStorage. Cuando una acción no se puede
// hacer (falta de monedas, ranura llena…) devuelven EL MISMO objeto que
// recibieron; Home.jsx usa eso para no guardar cuando no hay cambios.
//
// Quién las usa: pages/Home.jsx. Se prueban en pruebas/acciones.prueba.mjs.
// ============================================================================

import { CONFIG } from './config';
import { chestSlots, pickRelic } from './chests';
import { numeroRanurasAmuleto, numeroRanurasConsumibles } from './save';
import { buyNode, statLevel } from './tree';

// Probabilidad extra de reliquia rara por cada nivel de «suerteCofre».
const SUERTE_COFRE_POR_NIVEL = 0.05;

/**
 * Compra una mejora del árbol. Es `buyNode` del árbol: no hace nada si no
 * está disponible, está al máximo o faltan monedas.
 * @param {object} save  Guardado actual.
 * @param {string} idNodo
 * @returns {object} Guardado nuevo (o el mismo si no se pudo comprar).
 */
export function comprarNodo(save, idNodo) {
  return buyNode(save, idNodo);
}

/** Compra un amuleto de la tienda (una sola vez por amuleto). */
export function comprarAmuleto(save, id) {
  const precio = CONFIG.unlocks.amulets[id];
  if (precio === undefined || save.coins < precio) return save;
  if (save.amuletsUnlocked.includes(id)) return save;
  return {
    ...save,
    coins: save.coins - precio,
    amuletsUnlocked: [...save.amuletsUnlocked, id],
  };
}

/** Compra una unidad de un consumible de la tienda. */
export function comprarConsumible(save, id) {
  const precio = CONFIG.unlocks.consumibles[id];
  if (precio === undefined || save.coins < precio) return save;
  return {
    ...save,
    coins: save.coins - precio,
    consumibles: { ...save.consumibles, [id]: (save.consumibles[id] || 0) + 1 },
  };
}

/**
 * Equipa o quita un amuleto. Los amuletos equipados ocupan las ranuras
 * [principal, secundario] (la segunda solo existe con la mejora del árbol).
 */
export function elegirAmuleto(save, id) {
  if (!save.amuletsUnlocked.includes(id)) return save;
  const ranuras = [save.amuletSelected, save.loadout.amulet2 || null].slice(0, numeroRanurasAmuleto(save));
  const indice = ranuras.indexOf(id);
  if (indice >= 0) {
    ranuras[indice] = null;
  } else {
    const libre = ranuras.findIndex((r) => !r);
    if (libre < 0) return save;
    ranuras[libre] = id;
  }
  return {
    ...save,
    amuletSelected: ranuras[0],
    loadout: { ...save.loadout, amulet2: ranuras[1] || null },
  };
}

/** Equipa o quita un consumible (solo si hay ranura libre y unidades). */
export function alternarConsumible(save, id) {
  const ranuras = Array.from(
    { length: numeroRanurasConsumibles(save) },
    (_, i) => (save.loadout.consumibles || [])[i] || null,
  );
  const indice = ranuras.indexOf(id);
  if (indice >= 0) {
    ranuras[indice] = null;
  } else {
    const libre = ranuras.findIndex((r) => !r);
    if (libre < 0 || (save.consumibles[id] || 0) <= 0) return save;
    ranuras[libre] = id;
  }
  return { ...save, loadout: { ...save.loadout, consumibles: ranuras } };
}

/** Equipa o quita una reliquia (máximo `CONFIG.relics.maxEquipped`). */
export function alternarReliquia(save, id) {
  if (!(save.relics || []).includes(id)) return save;
  const equipadas = save.loadout.relics || [];
  let nuevas;
  if (equipadas.includes(id)) {
    nuevas = equipadas.filter((r) => r !== id);
  } else {
    if (equipadas.length >= CONFIG.relics.maxEquipped) return save;
    nuevas = [...equipadas, id];
  }
  return { ...save, loadout: { ...save.loadout, relics: nuevas } };
}

/** Activa o desactiva el desafío de la arena (monedas ×1,5). */
export function alternarDesafio(save) {
  return { ...save, loadout: { ...save.loadout, challenge: !save.loadout.challenge } };
}

/**
 * Abre un cofre: da sus monedas y, si queda alguna, una reliquia nueva.
 * No hace nada si el cofre no existe, no se alcanzó su nivel o ya se abrió.
 * Efecto secundario: la reliquia se elige con Math.random (ver pickRelic).
 * @param {object} save
 * @param {number} indice  Posición del cofre en chestSlots(save).
 */
export function reclamarCofre(save, indice) {
  const cofre = chestSlots(save)[indice];
  if (!cofre || save.maxLevel < cofre.level) return save;
  const abiertos = save.chestsClaimed || [];
  if (abiertos.includes(indice)) return save;
  const reliquia = pickRelic(save, SUERTE_COFRE_POR_NIVEL * statLevel(save, 'suerteCofre'));
  return {
    ...save,
    coins: save.coins + cofre.coins,
    relics: reliquia ? [...(save.relics || []), reliquia.id] : save.relics || [],
    chestsClaimed: [...abiertos, indice],
  };
}

/**
 * Prepara una partida: gasta una unidad de cada consumible equipado y
 * construye las opciones que recibe el motor de juego.
 * @returns {{ guardado: object, opciones: object }}
 *   `guardado`: guardado con los consumibles ya descontados (hay que
 *   persistirlo). `opciones`: lo que necesita GameScreen (runOptions).
 */
export function prepararPartida(save) {
  const ranuras = numeroRanurasConsumibles(save);
  const consumibles = { ...save.consumibles };
  // Solo se llevan los que quedan: sin unidades, no hay efecto.
  const equipados = (save.loadout.consumibles || [])
    .filter((id) => id && (consumibles[id] || 0) > 0)
    .slice(0, ranuras);
  equipados.forEach((id) => {
    consumibles[id] -= 1;
  });
  // La ranura se vacía al gastar la última unidad.
  const siguen = equipados.filter((id) => consumibles[id] > 0);
  const guardado = {
    ...save,
    consumibles,
    loadout: {
      ...save.loadout,
      consumibles: Array.from({ length: ranuras }, (_, i) => siguen[i] || null),
    },
  };
  const opciones = {
    amulet: save.amuletSelected,
    amulets: [save.amuletSelected, save.loadout.amulet2].filter(Boolean),
    consumibles: equipados,
    challenge: save.loadout.challenge,
    save: guardado,
  };
  return { guardado, opciones };
}

/**
 * Aplica el resultado de una partida al guardado: monedas ganadas, mejor
 * nivel, mejor puntuación, número de partidas y registro (últimas 8).
 * @param {object} base       Guardado con el que empezó la partida.
 * @param {object} resultado  { coins, level, maxLevel, won } del motor.
 * @param {string} [fecha]    AAAA-MM-DD (por defecto, hoy).
 * @returns {{ guardado: object, ganancia: number }}
 */
export function registrarResultado(base, resultado, fecha = new Date().toISOString().slice(0, 10)) {
  const ganancia = Math.max(0, Math.round(resultado.coins));
  const entrada = {
    level: resultado.level,
    coins: ganancia,
    maxLevel: resultado.maxLevel,
    won: !!resultado.won,
    date: fecha,
  };
  const guardado = {
    ...base,
    coins: base.coins + ganancia,
    maxLevel: Math.max(base.maxLevel, resultado.maxLevel),
    bestScore: Math.max(base.bestScore, ganancia),
    runs: base.runs + 1,
    log: [entrada, ...(base.log || [])].slice(0, 8),
  };
  return { guardado, ganancia };
}
