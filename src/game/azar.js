// Azar con semilla: la misma semilla produce siempre la misma partida.
//
// Cada uso tiene su propio flujo (mapa, manzanas, cartas…), derivado de la
// semilla y de un nombre. Así, comer en otro orden no cambia el mapa siguiente.

// Sin 0/O, 1/I/L: las semillas se leen y se copian a mano.
const LETRAS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const LARGO_SEMILLA = 6;

function mezclar(texto) {
  let h = 1779033703 ^ texto.length;
  for (let i = 0; i < texto.length; i += 1) {
    h = Math.imul(h ^ texto.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Generador de números en [0, 1), con la misma forma que Math.random.
 * @param {...(string|number)} partes  Semilla y nombre del flujo.
 */
export function crearAzar(...partes) {
  let a = mezclar(partes.join('|'));
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function nuevaSemilla(azar = Math.random) {
  let s = '';
  for (let i = 0; i < LARGO_SEMILLA; i += 1) s += LETRAS[Math.floor(azar() * LETRAS.length)];
  return s;
}

/** Limpia lo que escribe el jugador. Devuelve null si no es una semilla válida. */
export function leerSemilla(texto) {
  const s = String(texto || '').toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== LARGO_SEMILLA) return null;
  return [...s].every((c) => LETRAS.includes(c)) ? s : null;
}

export const entero = (azar, min, max) => min + Math.floor(azar() * (max - min + 1));
export const elegir = (azar, lista) => lista[Math.floor(azar() * lista.length)];
