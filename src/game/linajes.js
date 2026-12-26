// Linajes: cuando una familia de cartas reúne bastantes puntos, la serpiente
// despierta un rasgo. Solo toma UNO por partida, el primero que se completa: es
// lo que hace distinta una partida de otra. Con más puntos llega a su plenitud.
//
// Cada NIVEL de carta suma un punto a su familia, así que vale tanto subir pocas
// cartas como reunir muchas. Una maldita suma uno a todas: su precio abre caminos.
//
// Solo datos y funciones puras. El motor aplica cada efecto (busca «linaje(»).

import { CARD_DEFS } from './cards';

// `rangos`: puntos para despertar y para la plenitud. Al empezar, Valor solo tiene
// dos cartas de tres niveles: con 6 ya hay que completarlas, y con 7 su linaje casi
// no existiría. Defensa y Economía piden uno menos porque suelen elegirse después.
// `valores[rango - 1]` es lo que lee el motor.
export const LINAJES = {
  Valor: {
    id: 'dorado',
    rangos: [6, 10],
    nombre: 'Linaje dorado',
    aviso: ['Primera manzana: +2', 'Primera manzana: +4'],
    desc: ['La primera manzana de cada nivel da 2 segmentos más', 'La primera manzana de cada nivel da 4 segmentos más'],
    valores: [2, 4],
  },
  Movilidad: {
    id: 'viento',
    rangos: [4, 8],
    nombre: 'Linaje del viento',
    aviso: ['Giro justo: 2 s de calma', 'Giro justo: 4 s de calma'],
    desc: ['Girar a tiempo ante un choque detiene el derrumbe 2 s', 'Girar a tiempo ante un choque detiene el derrumbe 4 s'],
    valores: [14, 28],
  },
  Defensa: {
    id: 'piedra',
    rangos: [3, 7],
    nombre: 'Linaje de piedra',
    aviso: ['Derrumbe: 3 s más tarde', 'Derrumbe: 6 s más tarde'],
    desc: ['El derrumbe tarda 3 s más en empezar', 'El derrumbe tarda 6 s más en empezar'],
    valores: [21, 42],
  },
  Economía: {
    id: 'mercader',
    rangos: [3, 7],
    nombre: 'Linaje del mercader',
    aviso: ['Bonificación por tiempo +50 %', 'Bonificación por tiempo ×2'],
    desc: ['La bonificación por tiempo vale un 50 % más', 'La bonificación por tiempo vale el doble'],
    valores: [1.5, 2],
  },
};

// `desc` se lee con calma (carta, pausa, informe); `aviso` cabe en la línea de la partida.
export const RANGO_MAXIMO = 2;
export const FAMILIA_DE = Object.fromEntries(Object.entries(LINAJES).map(([familia, l]) => [l.id, familia]));

/** Puntos de cada familia con las cartas de la partida: { Valor: 3, … }. */
export function puntosLinaje(cartas) {
  const puntos = Object.fromEntries(Object.keys(LINAJES).map((f) => [f, 0]));
  Object.entries(cartas || {}).forEach(([id, nivel]) => {
    const def = CARD_DEFS[id];
    if (!def || !(nivel > 0)) return;
    if (def.kind === 'curse') Object.keys(puntos).forEach((f) => { puntos[f] += nivel; });
    else if (def.type in puntos) puntos[def.type] += nivel;
  });
  return puntos;
}

export const rangoDe = (familia, puntos) => LINAJES[familia].rangos.filter((r) => puntos >= r).length;

/**
 * Linaje tras cambiar las cartas. El que ya se tiene no se cambia nunca.
 * Si dos familias llegan a la vez (con una maldita), decide el orden de LINAJES.
 * @returns {null | { id: string, familia: string, rango: number }}
 */
export function linajeActual(cartas, actual = null) {
  const puntos = puntosLinaje(cartas);
  const familia = actual?.familia || Object.keys(LINAJES).find((f) => rangoDe(f, puntos[f]) > 0);
  if (!familia) return null;
  return { id: LINAJES[familia].id, familia, rango: rangoDe(familia, puntos[familia]) };
}

/**
 * Qué cambia al elegir una carta, para enseñarlo en ella. Con linaje, solo
 * cuenta el suyo; una vez pleno ya no hay nada que enseñar.
 * @returns {null | { familia, id, puntos, meta, despierta: 0|1|2 }}
 */
export function aporteLinaje(cartas, id, actual = null) {
  const def = CARD_DEFS[id];
  const antes = puntosLinaje(cartas);
  const despues = puntosLinaje({ ...cartas, [id]: (cartas?.[id] || 0) + 1 });
  const mejor = Object.keys(LINAJES).reduce((a, b) => (antes[b] > antes[a] ? b : a));
  const familia = actual?.familia || (def?.kind === 'curse' ? mejor : def?.type);
  if (!LINAJES[familia] || despues[familia] === antes[familia]) return null;
  const rango = rangoDe(familia, antes[familia]);
  if (rango >= RANGO_MAXIMO) return null;
  const sube = rangoDe(familia, despues[familia]);
  return {
    familia,
    id: LINAJES[familia].id,
    puntos: despues[familia],
    meta: LINAJES[familia].rangos[rango],
    despierta: sube > rango ? sube : 0,
  };
}
