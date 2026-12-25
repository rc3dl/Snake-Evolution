// Hitos permanentes: objetivos sin fecha ni azar. Cada uno da una reliquia
// concreta, así que con los cofres y los hitos se consiguen las ocho.
// El progreso sale de `save.estadisticas` (ver registrarResultado).

export const HITOS = [
  {
    id: 'porLosPelos',
    nombre: 'Por los pelos',
    desc: 'Sal de un nivel con el derrumbe a 3 filas o menos',
    meta: 3,
    reliquia: 'reloj',
    monedas: 150,
    progreso: (e) => e.escapes,
  },
  {
    id: 'granRacha',
    nombre: 'Gran racha',
    desc: 'Encadena un combo de 20 manzanas',
    meta: 20,
    reliquia: 'talisman',
    monedas: 200,
    progreso: (e) => e.comboMax,
  },
  {
    id: 'apetitoVoraz',
    nombre: 'Apetito voraz',
    desc: 'Come 600 manzanas en total',
    meta: 600,
    reliquia: 'cuenco',
    monedas: 150,
    progreso: (e) => e.manzanas,
  },
  {
    id: 'coleccionista',
    nombre: 'Coleccionista',
    desc: 'Lleva 8 cartas distintas en una misma partida',
    meta: 8,
    reliquia: 'brujula',
    monedas: 200,
    progreso: (e) => e.cartasMax,
  },
  {
    id: 'reinaDeLaArena',
    nombre: 'Reina de la arena',
    desc: 'Supera el nivel 5 en la arena',
    meta: 5,
    reliquia: 'moneda',
    monedas: 300,
    progreso: (e) => e.arenaMax,
  },
];

export function progresoHito(save, hito) {
  return Math.min(hito.meta, hito.progreso(save.estadisticas || {}) || 0);
}

export function hitoListo(save, hito) {
  return !(save.hitos || []).includes(hito.id) && progresoHito(save, hito) >= hito.meta;
}
