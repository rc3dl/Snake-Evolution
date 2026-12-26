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
import { chestSlots, monedasPremio, pickRelic } from './chests';
import { ASPECTOS, tieneAspecto } from './aspectos';
import { HITOS, hitoListo } from './hitos';
import { RETO_POR_ID } from './retos';
import { guardadoPorDefecto, numeroRanurasAmuleto, numeroRanurasConsumibles } from './save';
import { buyNode } from './tree';
import { brasaDisponible } from './brasas';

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
 * Abre un cofre: da sus monedas y, si queda alguna de cofre, su reliquia.
 * No hace nada si el cofre no existe, no se alcanzó su nivel o ya se abrió.
 * @param {object} save
 * @param {number} indice  Posición del cofre en chestSlots(save).
 */
export function reclamarCofre(save, indice) {
  const cofre = chestSlots(save)[indice];
  if (!cofre || save.maxLevel < cofre.level) return save;
  const abiertos = save.chestsClaimed || [];
  if (abiertos.includes(indice)) return save;
  const reliquia = pickRelic(save);
  return {
    ...save,
    coins: save.coins + monedasPremio(save, cofre.coins),
    relics: reliquia ? [...(save.relics || []), reliquia.id] : save.relics || [],
    chestsClaimed: [...abiertos, indice],
  };
}

/** Cobra un hito cumplido: monedas y su reliquia. */
export function reclamarHito(save, id) {
  const hito = HITOS.find((h) => h.id === id);
  if (!hito || !hitoListo(save, hito)) return save;
  const relics = save.relics || [];
  return {
    ...save,
    coins: save.coins + monedasPremio(save, hito.monedas),
    relics: !hito.reliquia || relics.includes(hito.reliquia) ? relics : [...relics, hito.reliquia],
    metaFijada: save.metaFijada === id ? null : save.metaFijada ?? null,
    hitos: [...(save.hitos || []), id],
  };
}

/** Compra un aspecto (y se lo pone) o se pone uno que ya tiene. */
export function elegirAspecto(save, id) {
  const aspecto = ASPECTOS[id];
  if (!aspecto || save.aspectos.puesto === id) return save;
  if (tieneAspecto(save, id)) return { ...save, aspectos: { ...save.aspectos, puesto: id } };
  if (aspecto.precio === null || save.coins < aspecto.precio) return save;
  return {
    ...save,
    coins: save.coins - aspecto.precio,
    aspectos: { propios: [...save.aspectos.propios, id], puesto: id },
  };
}

/** Fija un hito como meta (o la suelta si ya lo era). */
export function fijarMeta(save, id) {
  if (!HITOS.some((h) => h.id === id) || (save.hitos || []).includes(id)) return save;
  return { ...save, metaFijada: save.metaFijada === id ? null : id };
}

/** Enciende las `n` primeras brasas. Tocar la última encendida la apaga. */
export function ponerBrasa(save, n) {
  const antes = save.brasas?.puesta || 0;
  const puesta = n === antes ? n - 1 : n;
  if (puesta < 0 || puesta > brasaDisponible(save)) return save;
  return { ...save, brasas: { superada: save.brasas?.superada || 0, puesta } };
}

export function cambiarAjustes(save, cambios) {
  return { ...save, ajustes: { ...save.ajustes, ...cambios } };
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

/** Partida normal: consumibles gastados, ajustes y partida en curso anotada. */
export function empezarPartida(save, semilla = null) {
  const { guardado, opciones } = prepararPartida(save);
  const conMarca = {
    ...guardado,
    partidaEnCurso: {
      coins: 0,
      level: 1,
      superados: 0,
      consumibles: opciones.consumibles,
      semilla: semilla || '',
      arena: Boolean(opciones.challenge),
    },
  };
  return {
    guardado: conMarca,
    opciones: {
      ...opciones,
      save: conMarca,
      semilla,
      caminos: save.ajustes.caminos,
      dificultad: save.ajustes.dificultad,
      adaptacion: save.adaptacion,
      brasa: Math.min(save.brasas?.puesta || 0, brasaDisponible(save)),
    },
  };
}

/**
 * Opciones de un reto: mapas fijos y todos en igualdad (sin árbol ni equipo).
 * No gasta consumibles ni toca el progreso normal.
 */
export function prepararReto(save, id) {
  const reto = RETO_POR_ID[id];
  if (!reto) return null;
  const neutro = { ...guardadoPorDefecto(), amuletSelected: null };
  return {
    amulets: [],
    consumibles: [],
    challenge: Boolean(reto.reglas.arena),
    save: neutro,
    semilla: reto.semilla,
    caminos: 'generados',
    dificultad: 'fija',
    reglas: reto.reglas,
    metaNivel: reto.meta,
    reto: id,
  };
}

/** Anota un reto: mejor nivel y, la primera vez que se supera, su premio. */
export function registrarReto(save, resultado) {
  const reto = RETO_POR_ID[resultado.reto];
  if (!reto) return { guardado: save, ganancia: 0 };
  const antes = save.retos[reto.id] || { nivel: 0, hecho: false };
  const ganancia = resultado.won && !antes.hecho ? reto.premio : 0;
  return {
    ganancia,
    guardado: {
      ...save,
      coins: save.coins + ganancia,
      retos: {
        ...save.retos,
        [reto.id]: { nivel: Math.max(antes.nivel, resultado.superados || 0), hecho: antes.hecho || resultado.won },
      },
    },
  };
}

/** Punto de guardado durante la partida (al superar un nivel o comprar). */
export function anotarAvance(save, { coins, level, superados, semilla, jefes = {} }) {
  if (!save.partidaEnCurso) return save;
  return {
    ...save,
    maxLevel: Math.max(save.maxLevel, level, superados),
    partidaEnCurso: {
      ...save.partidaEnCurso,
      coins: Math.max(0, Math.round(coins)),
      level,
      superados,
      semilla: semilla || save.partidaEnCurso.semilla,
      jefes,
    },
  };
}

/**
 * La app se cerró con una partida a medias: se cobra lo ganado hasta el último
 * nivel superado. Si no se superó ninguno, se devuelven los consumibles.
 */
export function cerrarPartidaInterrumpida(save, fecha) {
  const p = save.partidaEnCurso;
  if (!p) return { guardado: save, aviso: null };
  if (p.superados < 1) {
    const consumibles = { ...save.consumibles };
    p.consumibles.forEach((id) => { consumibles[id] = (consumibles[id] || 0) + 1; });
    return {
      guardado: { ...save, consumibles, partidaEnCurso: null },
      aviso: p.consumibles.length ? 'Tu última partida se cortó al empezar: recuperas los consumibles.' : null,
    };
  }
  const { guardado, ganancia } = registrarResultado(
    save,
    { coins: p.coins, level: p.level, maxLevel: p.level, won: false, interrumpida: true, semilla: p.semilla || undefined, arena: p.arena, jefes: p.jefes },
    fecha,
  );
  return { guardado, aviso: `Tu última partida se cortó: has cobrado ${ganancia} monedas de lo que llevabas.` };
}

/** Marcas con cada jefe. Con conocerlo ya aparece (`veces: 0`). Guarda veces, mejor tiempo y si alguna vez salió limpio. */
function sumarJefes(antes = {}, vencidos = {}) {
  const despues = { ...antes };
  Object.entries(vencidos).forEach(([id, r]) => {
    const a = antes[id] || { veces: 0, mejorMs: 0, sinGolpes: false, seguidos: false };
    if (!r.vencido) { despues[id] = a; return; }
    despues[id] = {
      veces: a.veces + 1,
      mejorMs: a.mejorMs ? Math.min(a.mejorMs, r.ms) : r.ms,
      sinGolpes: a.sinGolpes || r.sinGolpes,
      seguidos: a.seguidos || r.seguidos,
    };
  });
  return despues;
}

/** Suma lo que cuenta para los hitos. */
function sumarEstadisticas(antes, r) {
  const mayor = (a, b) => Math.max(a, b || 0);
  return {
    manzanas: antes.manzanas + (r.applesEaten || 0),
    escapes: antes.escapes + (r.escapes || 0),
    comboMax: mayor(antes.comboMax, r.comboMax),
    cartasMax: mayor(antes.cartasMax, Object.keys(r.cards || {}).length),
    arenaMax: r.arena ? mayor(antes.arenaMax, r.superados) : antes.arenaMax,
    victorias: antes.victorias + (r.won && r.reason === 'victory' ? 1 : 0),
    doradas: (antes.doradas || 0) + (r.doradas || 0),
    rescates: (antes.rescates || 0) + (r.rescates || 0),
    limpiosMax: mayor(antes.limpiosMax || 0, r.limpios),
    largoMax: mayor(antes.largoMax || 0, r.largoMax),
  };
}

const mejorLinaje = (antes, { id, rango }) => ({ ...antes, [id]: Math.max(antes?.[id] || 0, rango) });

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
    ...(resultado.semilla ? { semilla: resultado.semilla, versionMapas: resultado.versionMapas ?? 0 } : {}),
    ...(resultado.arena ? { arena: true } : {}),
    ...(resultado.interrumpida ? { interrumpida: true } : {}),
  };
  const guardado = {
    ...base,
    coins: base.coins + ganancia,
    maxLevel: Math.max(base.maxLevel, resultado.maxLevel),
    bestScore: Math.max(base.bestScore, ganancia),
    runs: base.runs + 1,
    log: [entrada, ...(base.log || [])].slice(0, 8),
    partidaEnCurso: null,
    estadisticas: sumarEstadisticas(base.estadisticas, resultado),
    jefes: sumarJefes(base.jefes, resultado.jefes),
    ...(resultado.linaje ? { linajes: mejorLinaje(base.linajes, resultado.linaje) } : {}),
    ...(resultado.won && resultado.brasa > (base.brasas?.superada || 0)
      ? { brasas: { ...base.brasas, superada: resultado.brasa } }
      : {}),
    ...(resultado.adaptacion && !resultado.semillaElegida ? { adaptacion: resultado.adaptacion } : {}),
  };
  return { guardado, ganancia };
}
