// Hitos permanentes: objetivos sin fecha ni azar. Dan monedas, a veces una
// reliquia concreta (con los cofres se consiguen las ocho) y a veces un aspecto:
// el aspecto dice qué hito lo abre (`hito` en aspectos.js), no al revés.
// El progreso sale siempre del guardado (ver registrarResultado).

import { LINAJES } from './linajes';
import { RETOS } from './retos';

// Cada familia tiene su forma de medalla (herramientas/generar_progresion.py).
export const FAMILIAS_HITO = {
  camino: 'Camino',
  dominio: 'Dominio',
  hallazgo: 'Hallazgos',
  jefe: 'Hondón',
  brasa: 'Brasas',
};

export const HONDON_RAPIDO = 60000; // ms

const contar = (valores, vale) => Object.values(valores || {}).filter(vale).length;

export const HITOS = [
  // ---- Camino: llegan jugando.
  { id: 'primeraTrampilla', familia: 'camino', icono: 'trampilla', nombre: 'Hacia abajo', desc: 'Cruza tu primera trampilla', meta: 1, monedas: 60, progreso: (e, g) => (g.maxLevel > 1 ? 1 : 0) },
  { id: 'refugio', familia: 'camino', icono: 'farol', nombre: 'Luz en el fondo', desc: 'Supera el nivel 5 y llega al refugio', meta: 5, monedas: 150, progreso: (e, g) => Math.max(0, g.maxLevel - 1) },
  { id: 'apetitoVoraz', familia: 'camino', icono: 'carta-banquete', nombre: 'Apetito voraz', desc: 'Come 600 manzanas en total', meta: 600, reliquia: 'cuenco', monedas: 150, progreso: (e) => e.manzanas },
  { id: 'cosechaDorada', familia: 'camino', icono: 'carta-cosecha', nombre: 'Brillo entre la hierba', desc: 'Come 80 manzanas doradas en total', meta: 80, monedas: 300, progreso: (e) => e.doradas },
  { id: 'granBanquete', familia: 'camino', icono: 'reliquia-cuenco', nombre: 'Hambre de siglos', desc: 'Come 3.000 manzanas en total', meta: 3000, monedas: 1200, progreso: (e) => e.manzanas },

  // ---- Dominio: piden jugar mejor.
  { id: 'porLosPelos', familia: 'dominio', icono: 'reliquia-reloj', nombre: 'Por los pelos', desc: 'Sal 3 veces de un nivel con el derrumbe a 3 filas o menos', meta: 3, reliquia: 'reloj', monedas: 150, progreso: (e) => e.escapes },
  { id: 'granRacha', familia: 'dominio', icono: 'carta-racha', nombre: 'Gran racha', desc: 'Encadena un combo de 20 manzanas', meta: 20, reliquia: 'talisman', monedas: 200, progreso: (e) => e.comboMax },
  { id: 'reflejos', familia: 'dominio', icono: 'carta-reflejos', nombre: 'Giro a tiempo', desc: 'Sálvate 25 veces girando justo antes de chocar', meta: 25, monedas: 250, progreso: (e) => e.rescates },
  { id: 'pasoLimpio', familia: 'dominio', icono: 'limpio', nombre: 'Ni un rasguño', desc: 'Supera 7 niveles sin un solo golpe en la misma partida', meta: 7, monedas: 400, progreso: (e) => e.limpiosMax },
  { id: 'cuerpoEntero', familia: 'dominio', icono: 'carta-gigante', nombre: 'La que rodea el muro', desc: 'Alcanza 60 segmentos', meta: 60, monedas: 500, progreso: (e) => e.largoMax },
  { id: 'reinaDeLaArena', familia: 'dominio', icono: 'arena', nombre: 'Reina de la arena', desc: 'Supera el nivel 5 en la arena', meta: 5, reliquia: 'moneda', monedas: 300, progreso: (e) => e.arenaMax },
  { id: 'fondo', familia: 'dominio', icono: 'copa', nombre: 'El fondo del pozo', desc: 'Completa los diez niveles', meta: 1, monedas: 500, progreso: (e) => e.victorias },

  // ---- Hallazgos: piden probar otras cosas.
  { id: 'primerLinaje', familia: 'hallazgo', icono: 'linaje-dorado', nombre: 'Algo despierta', desc: 'Despierta un linaje', meta: 1, monedas: 100, progreso: (e, g) => contar(g.linajes, (r) => r > 0) },
  { id: 'coleccionista', familia: 'hallazgo', icono: 'reliquia-brujula', nombre: 'Coleccionista', desc: 'Lleva 8 cartas distintas en una misma partida', meta: 8, reliquia: 'brujula', monedas: 200, progreso: (e) => e.cartasMax },
  { id: 'todosLosLinajes', familia: 'hallazgo', icono: 'linaje-viento', nombre: 'Cuatro sangres', desc: 'Despierta los cuatro linajes en partidas distintas', meta: Object.keys(LINAJES).length, monedas: 500, progreso: (e, g) => contar(g.linajes, (r) => r > 0) },
  { id: 'plenitud', familia: 'hallazgo', icono: 'linaje-piedra', nombre: 'Plenitud', desc: 'Lleva dos linajes distintos a su plenitud', meta: 2, monedas: 600, progreso: (e, g) => contar(g.linajes, (r) => r > 1) },
  { id: 'maestraDeRetos', familia: 'hallazgo', icono: 'retos', nombre: 'Caminos fijos', desc: 'Supera cuatro retos', meta: 4, monedas: 600, progreso: (e, g) => RETOS.filter((r) => g.retos?.[r.id]?.hecho).length },

  // ---- Hondón: no se nombran hasta conocerlo (`familiaVisible`).
  { id: 'hondon', familia: 'jefe', icono: 'hondon', nombre: 'La losa y la bestia', desc: 'Libera a Hondón', meta: 1, monedas: 400, progreso: (e, g) => g.jefes?.hondon?.veces },
  { id: 'hondonLimpio', familia: 'jefe', icono: 'limpio', nombre: 'Ni la rozó', desc: 'Libera a Hondón sin recibir un golpe', meta: 1, monedas: 400, progreso: (e, g) => (g.jefes?.hondon?.sinGolpes ? 1 : 0) },
  { id: 'hondonRapido', familia: 'jefe', icono: 'reliquia-reloj', nombre: 'Un minuto', desc: 'Libera a Hondón en menos de 60 segundos', meta: 1, monedas: 400, progreso: (e, g) => (g.jefes?.hondon?.mejorMs > 0 && g.jefes.hondon.mejorMs < HONDON_RAPIDO ? 1 : 0) },
  { id: 'hondonSeguido', familia: 'jefe', icono: 'losa', nombre: 'A la primera', desc: 'Rodea a Hondón las tres veces seguidas, sin dejar escapar ninguna', meta: 1, monedas: 400, progreso: (e, g) => (g.jefes?.hondon?.seguidos ? 1 : 0) },

  // ---- Brasas: para quien ya ha ganado y quiere más.
  { id: 'brasa1', familia: 'brasa', icono: 'brasa', nombre: 'La primera brasa', desc: 'Gana con la brasa 1 encendida', meta: 1, monedas: 600, progreso: (e, g) => g.brasas?.superada },
  { id: 'brasa3', familia: 'brasa', icono: 'brasa', nombre: 'Fuego vivo', desc: 'Gana con la brasa 3 encendida', meta: 3, monedas: 1200, progreso: (e, g) => g.brasas?.superada },
  { id: 'brasa5', familia: 'brasa', icono: 'brasa', nombre: 'La fragua entera', desc: 'Gana con las cinco brasas encendidas', meta: 5, monedas: 2500, progreso: (e, g) => g.brasas?.superada },
];

/** Una familia no se enseña hasta que existe para el jugador: nada de adelantos ni de metas imposibles. */
export function familiaVisible(save, familia) {
  if (familia === 'brasa') return save.estadisticas?.victorias > 0;
  if (familia === 'jefe') return Boolean(save.jefes?.hondon);
  return true;
}

export function progresoHito(save, hito) {
  return Math.min(hito.meta, hito.progreso(save.estadisticas || {}, save) || 0);
}

export function hitoCobrado(save, hito) {
  return (save.hitos || []).includes(hito.id);
}

export function hitoListo(save, hito) {
  return !hitoCobrado(save, hito) && progresoHito(save, hito) >= hito.meta;
}
