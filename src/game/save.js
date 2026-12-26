// ============================================================================
// Guardado
// ----------------------------------------------------------------------------
// Un único objeto en localStorage, siempre bajo la misma clave.
//
//  - Migraciones encadenadas (MIGRACIONES): cada versión sabe pasar a la
//    siguiente. Un guardado viejo recorre todas; nunca se descarta.
//  - Copia: al abrir el juego, el último guardado bueno se copia aparte. Si el
//    principal está dañado se recupera de ahí, y el dañado se conserva.
//  - Un guardado de una versión futura se conserva intacto en otra clave.
//  - Los campos que esta versión no conoce no se borran.
// ============================================================================

import { AMULETS, CONFIG, CONSUMIBLES, RELICS, SAVE_KEY } from './config';
import { NODE_BY_ID, TREE, costeNivel, nodeMax, statLevel } from './tree';
import { AJUSTES_INICIALES, leerAjustes } from './ajustes';
import { ASPECTOS, ASPECTO_INICIAL, tieneAspecto } from './aspectos';
import { HITOS } from './hitos';
import { RETO_POR_ID } from './retos';
import { BRASAS } from './brasas';
import { sanearObras } from './obras';
import { FAMILIA_DE, RANGO_MAXIMO } from './linajes';

export const VERSION_GUARDADO = 4;
export const CLAVE_COPIA = `${SAVE_KEY}_copia`;
export const CLAVE_DANADO = `${SAVE_KEY}_danado`;
export const CLAVE_FUTURO = `${SAVE_KEY}_futuro`;

const JEFES = ['hondon'];
const RELIC_IDS = Object.keys(RELICS);
const ESTADISTICAS = ['manzanas', 'escapes', 'comboMax', 'cartasMax', 'arenaMax', 'victorias', 'doradas', 'rescates', 'limpiosMax', 'largoMax'];

export function numeroRanurasConsumibles(save) {
  return 2 + (statLevel(save, 'consumibleExtra') >= 1 ? 1 : 0);
}

export function numeroRanurasAmuleto(save) {
  return 1 + (statLevel(save, 'amuleto2') >= 1 ? 1 : 0);
}

export function guardadoPorDefecto() {
  return {
    version: VERSION_GUARDADO,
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
    // Partida sin terminar: si la app se cierra, sus monedas no se pierden.
    partidaEnCurso: null,
    ajustes: { ...AJUSTES_INICIALES },
    estadisticas: Object.fromEntries(ESTADISTICAS.map((k) => [k, 0])),
    hitos: [],
    aspectos: { propios: [ASPECTO_INICIAL], puesto: ASPECTO_INICIAL },
    adaptacion: { paso: 0, notas: [] },
    retos: {},
    jefes: {}, // { hondon: { veces, mejorMs, sinGolpes, seguidos } }: aparece al conocerlo
    linajes: {}, // mejor rango con cada uno: { dorado: 1 }
    brasas: { superada: 0, puesta: 0 },
    // Obras del campamento: { hechas: [id], puestas: { lugar: id } }.
    obras: { hechas: [], puestas: {} },
    metaFijada: null,
  };
}

// ---------------------------------------------------------------- migraciones
// Hasta la v3 cada compra encarecía TODO el árbol un 14 %. Al pasar a precios
// por nodo se conservan las compras y se devuelve la diferencia, estimando que
// se compró de lo barato a lo caro.
export function reembolsoArbol(tree) {
  const niveles = [];
  Object.entries(tree || {}).forEach(([id, nivel]) => {
    const nodo = NODE_BY_ID[id];
    if (!nodo || nodo.kind === 'root') return;
    const total = Math.min(nodeMax(nodo), Math.floor(Number(nivel) || 0));
    for (let i = 0; i < total; i += 1) niveles.push({ base: nodo.base, ahora: costeNivel(nodo, i) });
  });
  niveles.sort((a, b) => a.base - b.base);
  const antes = niveles.reduce((s, n, i) => s + Math.round(n.base * 1.14 ** i), 0);
  const ahora = niveles.reduce((s, n) => s + n.ahora, 0);
  return Math.max(0, antes - ahora);
}

const MIGRACIONES = {
  1: (g) => ({ ...g, version: 2 }),
  2: (g) => ({ ...g, version: 3 }),
  3: (g) => ({ ...g, version: 4, coins: (Number(g.coins) || 0) + reembolsoArbol(g.tree) }),
};

export function migrar(crudo) {
  let g = crudo;
  let version = Number.isInteger(g.version) && g.version >= 1 ? g.version : 1;
  while (version < VERSION_GUARDADO) {
    g = MIGRACIONES[version](g);
    version += 1;
  }
  return g;
}

// ---------------------------------------------------------------- lectura segura
const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback);
const ent = (v, fallback) => Math.floor(num(v, fallback));
const arr = (v, fallback) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : fallback);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

function leerPartidaEnCurso(v) {
  if (!v || typeof v !== 'object') return null;
  return {
    coins: num(v.coins, 0),
    level: Math.max(1, ent(v.level, 1)),
    superados: ent(v.superados, 0),
    consumibles: arr(v.consumibles, []).filter((id) => CONSUMIBLES[id]),
    semilla: typeof v.semilla === 'string' ? v.semilla : '',
    arena: Boolean(v.arena),
    jefes: leerVencidos(v.jefes),
  };
}

// Jefes encontrados en una partida.
function leerVencidos(v) {
  return Object.fromEntries(Object.entries(obj(v)).filter(([id]) => JEFES.includes(id)).map(([id, r]) => [
    id, { vencido: Boolean(obj(r).vencido), ms: ent(obj(r).ms, 0), sinGolpes: Boolean(obj(r).sinGolpes), seguidos: Boolean(obj(r).seguidos) },
  ]));
}

// Marcas permanentes con cada jefe.
function leerJefes(v) {
  return Object.fromEntries(Object.entries(obj(v)).filter(([id, r]) => JEFES.includes(id) && r && typeof r === 'object').map(([id, r]) => [
    id, { veces: ent(r.veces, 0), mejorMs: ent(r.mejorMs, 0), sinGolpes: Boolean(r.sinGolpes), seguidos: Boolean(r.seguidos) },
  ]));
}

function leerRegistro(log) {
  if (!Array.isArray(log)) return [];
  return log
    .filter((r) => r && typeof r === 'object')
    .slice(0, 8)
    .map((r) => ({
      level: ent(r.level, 1),
      coins: Math.round(num(r.coins, 0)),
      maxLevel: ent(r.maxLevel, 1),
      won: !!r.won,
      date: typeof r.date === 'string' ? r.date : '',
      ...(typeof r.semilla === 'string' ? { semilla: r.semilla } : {}),
      ...(Number.isInteger(r.versionMapas) ? { versionMapas: r.versionMapas } : {}),
      ...(r.arena ? { arena: true } : {}),
      ...(r.interrumpida ? { interrumpida: true } : {}),
    }));
}

export function sanear(raw) {
  const base = guardadoPorDefecto();
  if (!raw || typeof raw !== 'object') return base;

  const tree = {};
  const rawTree = obj(raw.tree);
  TREE.forEach((node) => {
    const lvl = ent(rawTree[node.id], 0);
    if (lvl > 0) tree[node.id] = Math.min(nodeMax(node), lvl);
  });

  const slots = numeroRanurasConsumibles({ tree });
  const amuletCount = numeroRanurasAmuleto({ tree });

  const consumibles = { ...base.consumibles };
  Object.keys(consumibles).forEach((k) => {
    consumibles[k] = ent(obj(raw.consumibles)[k], 0);
  });

  const amuletsUnlocked = Array.from(new Set(['semilla', ...arr(raw.amuletsUnlocked, []).filter((id) => AMULETS[id])]));
  const rawLoadout = obj(raw.loadout);
  const rawConsum = Array.isArray(rawLoadout.consumibles) ? rawLoadout.consumibles : [];
  const relics = Array.from(new Set(arr(raw.relics, []).filter((id) => RELIC_IDS.includes(id))));

  const estadisticas = Object.fromEntries(ESTADISTICAS.map((k) => [k, ent(obj(raw.estadisticas)[k], 0)]));
  const propios = Array.from(new Set([ASPECTO_INICIAL, ...arr(obj(raw.aspectos).propios, []).filter((id) => ASPECTOS[id])]));
  const puesto = obj(raw.aspectos).puesto;
  const hitos = arr(raw.hitos, []).filter((id) => HITOS.some((h) => h.id === id));
  const puedePonerse = Boolean(ASPECTOS[puesto]) && tieneAspecto({ aspectos: { propios }, estadisticas, hitos }, puesto);
  const paso = obj(raw.adaptacion).paso;

  const retos = {};
  Object.entries(obj(raw.retos)).forEach(([id, r]) => {
    if (RETO_POR_ID[id]) retos[id] = { nivel: ent(obj(r).nivel, 0), hecho: Boolean(obj(r).hecho) };
  });

  const linajes = {};
  Object.entries(obj(raw.linajes)).forEach(([id, rango]) => {
    if (FAMILIA_DE[id] && ent(rango, 0) > 0) linajes[id] = Math.min(RANGO_MAXIMO, ent(rango, 0));
  });
  const superada = Math.min(BRASAS.length, ent(obj(raw.brasas).superada, 0));
  const tope = estadisticas.victorias > 0 ? Math.min(BRASAS.length, superada + 1) : 0;

  // Campos de otra versión: se conservan tal cual.
  const ajenos = Object.fromEntries(Object.entries(raw).filter(([k]) => !(k in base)));

  return {
    ...ajenos,
    version: VERSION_GUARDADO,
    coins: num(raw.coins, 0),
    tree,
    amuletsUnlocked,
    // `null` = el jugador se quitó el amuleto; solo un valor desconocido vuelve a «Semilla».
    amuletSelected:
      raw.amuletSelected === null || amuletsUnlocked.includes(raw.amuletSelected) ? raw.amuletSelected : 'semilla',
    consumibles,
    loadout: {
      challenge: !!rawLoadout.challenge,
      consumibles: Array.from({ length: slots }, (_, i) => (consumibles[rawConsum[i]] > 0 ? rawConsum[i] : null)),
      amulet2: amuletCount > 1 && amuletsUnlocked.includes(rawLoadout.amulet2) ? rawLoadout.amulet2 : null,
      relics: arr(rawLoadout.relics, []).filter((id) => relics.includes(id)).slice(0, CONFIG.relics.maxEquipped),
    },
    relics,
    maxLevel: ent(raw.maxLevel, 0),
    bestScore: num(raw.bestScore, 0),
    runs: ent(raw.runs, 0),
    log: leerRegistro(raw.log),
    chestsClaimed: Array.isArray(raw.chestsClaimed)
      ? raw.chestsClaimed.filter((i) => Number.isInteger(i) && i >= 0)
      : [],
    partidaEnCurso: leerPartidaEnCurso(raw.partidaEnCurso),
    ajustes: leerAjustes(raw.ajustes),
    estadisticas,
    hitos,
    aspectos: { propios, puesto: puedePonerse ? puesto : ASPECTO_INICIAL },
    adaptacion: {
      paso: Number.isInteger(paso) ? Math.max(-3, Math.min(3, paso)) : 0,
      notas: Array.isArray(obj(raw.adaptacion).notas)
        ? obj(raw.adaptacion).notas.filter((n) => [-1, 0, 1].includes(n)).slice(-3)
        : [],
    },
    retos,
    jefes: leerJefes(raw.jefes),
    linajes,
    brasas: { superada, puesta: Math.min(tope, ent(obj(raw.brasas).puesta, 0)) },
    obras: sanearObras(raw.obras),
    metaFijada: HITOS.some((h) => h.id === raw.metaFijada) ? raw.metaFijada : null,
  };
}

// ---------------------------------------------------------------- almacén
const leerClave = (clave) => {
  try { return window.localStorage.getItem(clave); } catch { return null; }
};
const escribirClave = (clave, valor) => {
  try {
    window.localStorage.setItem(clave, valor);
    return true;
  } catch {
    return false;
  }
};

function interpretar(texto) {
  if (!texto) return null;
  try {
    const crudo = JSON.parse(texto);
    if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) return null;
    return { crudo, guardado: sanear(migrar(crudo)) };
  } catch {
    return null;
  }
}

/**
 * Carga el guardado y cuenta qué ha pasado.
 * @returns {{ guardado: object, aviso: null|'recuperado'|'danado'|'futuro' }}
 */
export function cargarConDiagnostico() {
  const texto = leerClave(SAVE_KEY);
  const principal = interpretar(texto);
  if (principal) {
    if (principal.crudo.version > VERSION_GUARDADO) {
      escribirClave(CLAVE_FUTURO, texto);
      return { guardado: principal.guardado, aviso: 'futuro' };
    }
    escribirClave(CLAVE_COPIA, texto);
    return { guardado: principal.guardado, aviso: null };
  }
  if (texto) escribirClave(CLAVE_DANADO, texto);
  const copia = interpretar(leerClave(CLAVE_COPIA));
  if (copia) return { guardado: copia.guardado, aviso: 'recuperado' };
  return { guardado: guardadoPorDefecto(), aviso: texto ? 'danado' : null };
}

export function cargarGuardado() {
  return cargarConDiagnostico().guardado;
}

/** Guarda el progreso. Devuelve false si el dispositivo no lo ha aceptado. */
export function guardarProgreso(save) {
  return escribirClave(SAVE_KEY, JSON.stringify(save));
}

// ---------------------------------------------------------------- exportar / importar
const PREFIJO = 'SNAKE4';

function suma(texto) {
  let h = 5381;
  for (let i = 0; i < texto.length; i += 1) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Texto para copiar y llevar la partida a otro dispositivo. */
export function exportarGuardado(save) {
  const bytes = new TextEncoder().encode(JSON.stringify(save));
  let binario = '';
  bytes.forEach((b) => { binario += String.fromCharCode(b); });
  const cuerpo = btoa(binario);
  return `${PREFIJO}.${cuerpo}.${suma(cuerpo)}`;
}

/** @returns {{ guardado: object } | { error: string }} */
export function importarGuardado(texto) {
  const partes = String(texto || '').replace(/\s+/g, '').split('.');
  if (partes.length !== 3 || partes[0] !== PREFIJO) return { error: 'Ese texto no es una partida de Snake Evolution.' };
  if (suma(partes[1]) !== partes[2]) return { error: 'El texto está incompleto o cambiado. Cópialo otra vez entero.' };
  try {
    const bytes = Uint8Array.from(atob(partes[1]), (c) => c.charCodeAt(0));
    const leido = interpretar(new TextDecoder().decode(bytes));
    if (leido) return { guardado: leido.guardado };
  } catch { /* se informa abajo */ }
  return { error: 'No se ha podido leer la partida.' };
}

/** Guarda la partida actual como copia antes de sustituirla por otra. */
export function copiarAntesDeSustituir(save) {
  return escribirClave(CLAVE_COPIA, JSON.stringify(save));
}
